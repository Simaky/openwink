import { AUTH_KEY_LENGTH, AuthPacket, BINDING_DELETE_FLAG, BindingType, BLE, CANCEL_COMMAND_PAYLOAD, DebugLevel, DefaultCommandValue, DELAY_PREFIX, MAX_CUSTOM_CMD_SEQUENCE_LENGTH, OTAControlCommand, SettingFlag } from "../helper/Constants";
import { base64ToBytes, bytesToBase64, sleep } from "../helper/Functions";
import { UpdatingStatus } from "../helper/Types";
import { DeviceUUIDStore } from "../Storage/DeviceUUIDStore";

const { WINK, OTA, SETTINGS } = BLE.SERVICES;
const MOCK_ID = "MOCK-OPENWINK";
const TOKEN_CHARSET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const UP = 100;
const DOWN = 0;
const SIDES = [0, 1];
const SIDE_NAMES = ["LEFT", "RIGHT"];
const DEFAULT_MOVE_TIME_MS = 625;
const PAYLOAD_MAX = 180;
const OTA_SIGNATURE_LEN = 512;
const APP_DESC_LEN = 256;
const V = DefaultCommandValue;
const { ERROR: E, WARN: W, INFO: I, DEBUG: D, VERBOSE } = DebugLevel;

type Dir = "UP" | "DOWN";
type Snapshot = { pos: number[]; lastDir: Dir[] };
type Listener = (error: Error | null, characteristic: { value: string } | null) => void;

const flip = (dir: Dir): Dir => (dir === "UP" ? "DOWN" : "UP");
const hex = (value: number) => `0x${value.toString(16).toUpperCase().padStart(2, "0")}`;

// Stands in for BleManager when EXPO_PUBLIC_MOCK_BLE=true, behaves like the firmware in openwink-mcu-platformio
export class MockBleManager {
  private connected = false;
  private asleep = false;
  private scanTimer: ReturnType<typeof setInterval> | undefined;
  private monitors = new Map<string, Set<Listener>>();
  private disconnectListeners = new Set<(error: null, device: object) => void>();

  // the module keeps whatever key the phone has, so pairing survives an app restart
  private key: number[] = Array.from(DeviceUUIDStore.get() ?? "", (c) => c.charCodeAt(0) & 0xff);
  private activeKey: number[] = [];
  private auth: "none" | "waitKey" | "offer" | "waitEcho" | "established" = "none";
  private authTimer: ReturnType<typeof setTimeout> | undefined;

  private version = [1, 0, 6];
  private pos = [DOWN, DOWN];
  private lastDir: Dir[] = ["DOWN", "DOWN"];
  private moveTime = [DEFAULT_MOVE_TIME_MS, DEFAULT_MOVE_TIME_MS];
  private sides: Promise<void>[] = [Promise.resolve(), Promise.resolve()];
  private commands: Promise<void> = Promise.resolve();
  private queued = 0;
  private busy = 0;
  private custom: "idle" | "running" | "stopping" = "idle";
  private stopDelay = () => { };

  private waveDelay = 50;
  private sleepyTargets = [50, 50];
  private orientation = 0;
  private buttonStatus = 1;
  private buttonDelay = 500;
  private debugLevel = DebugLevel.NONE;

  private ota: { total: number; received: number; image: number[] } | null = null;
  private otaStatus = UpdatingStatus.IDLE;
  private otaProgress = 0;

  private device: object = {
    id: MOCK_ID,
    name: "OpenWink",
    mtu: 185,
    serviceUUIDs: [WINK.UUID, OTA.UUID, SETTINGS.UUID],
    onDisconnected: (listener: (error: null, device: object) => void) => {
      this.disconnectListeners.add(listener);
      return { remove: () => this.disconnectListeners.delete(listener) };
    },
    discoverAllServicesAndCharacteristics: async () => this.device,
    requestMTU: async () => this.device,
    isConnected: async () => this.connected,
    cancelConnection: async () => {
      this.drop();
      return this.device;
    },
    readCharacteristicForService: async (_service: string, char: string) => this.read(char),
    writeCharacteristicWithResponseForService: async (_service: string, char: string, value: string) => this.write(char, value),
    writeCharacteristicWithoutResponseForService: async (_service: string, char: string, value: string) => this.write(char, value),
    monitorCharacteristicForService: (_service: string, char: string, listener: Listener) => {
      this.monitors.set(char, (this.monitors.get(char) ?? new Set<Listener>()).add(listener));
      if (char === WINK.CHARS.HEADLIGHT_STATUS) this.notifyStatus();
      else if (char === OTA.CHARS.SOFTWARE_STATUS) this.notify(char, [this.otaStatus]);
      return { remove: () => this.monitors.get(char)?.delete(listener) };
    },
  };

  startDeviceScan(_uuids: string[] | null, _options: object, listener: (error: null, device: object) => void) {
    clearInterval(this.scanTimer);
    this.scanTimer = setInterval(() => {
      if (!this.connected && !this.asleep) listener(null, this.device);
    }, 1000);
  }

  async stopDeviceScan() {
    clearInterval(this.scanTimer);
  }

  async isDeviceConnected(id: string) {
    return this.connected && id === MOCK_ID;
  }

  async connectedDevices(_uuids: string[]) {
    return this.connected ? [this.device] : [];
  }

  async cancelDeviceConnection(_id: string) {
    this.drop();
    return this.device;
  }

  async connectToDevice(id: string) {
    await sleep(300);
    if (id !== MOCK_ID || this.asleep) throw new Error(`Device ${id} could not be connected`);
    this.connected = true;
    this.auth = this.key.length ? "waitKey" : "offer";
    this.activeKey = this.key.length ? this.key : Array.from({ length: AUTH_KEY_LENGTH }, () => TOKEN_CHARSET.charCodeAt(Math.floor(Math.random() * TOKEN_CHARSET.length)));
    this.authTimer = setTimeout(() => {
      if (this.auth !== "established") this.fail();
    }, 5000);
    return this.device;
  }

  private drop() {
    if (!this.connected) return;
    this.connected = false;
    this.auth = "none";
    this.debugLevel = DebugLevel.NONE;
    clearTimeout(this.authTimer);
    this.ota = null;
    this.otaStatus = UpdatingStatus.IDLE;
    this.otaProgress = 0;
    this.monitors.clear();
    setTimeout(() => this.disconnectListeners.forEach((listener) => listener(null, this.device)));
  }

  private dropAfter(ms: number) {
    setTimeout(() => this.drop(), ms);
  }

  private fail() {
    this.notify(SETTINGS.CHARS.AUTH, [AuthPacket.FAIL]);
    this.dropAfter(40);
  }

  private notify(char: string, bytes: number[]) {
    if (!this.connected) return;
    const value = bytesToBase64(bytes);
    setTimeout(() => this.monitors.get(char)?.forEach((listener) => listener(null, { value })));
  }

  private log(level: DebugLevel, tag: string, message: string) {
    if (level > this.debugLevel || this.auth !== "established") return;
    this.notify(SETTINGS.CHARS.DEBUG, Array.from(`[${"?EWIDV"[level]}][${tag}] ${message}\n`, (c) => c.charCodeAt(0)));
  }

  private status() {
    const [left, right] = this.moveTime;
    return [this.busy, this.pos[0], this.pos[1], left & 0xff, left >> 8, right & 0xff, right >> 8];
  }

  private notifyStatus() {
    this.notify(WINK.CHARS.HEADLIGHT_STATUS, this.status());
  }

  private async read(char: string) {
    if (!this.connected) throw new Error(`Device ${MOCK_ID} is not connected`);
    const values: Record<string, number[]> = {
      [WINK.CHARS.HEADLIGHT_STATUS]: this.status(),
      [OTA.CHARS.FIRMWARE_VERSION]: this.version,
      [OTA.CHARS.SOFTWARE_UPDATING]: [this.otaProgress],
      [OTA.CHARS.SOFTWARE_STATUS]: [this.otaStatus],
    };
    if (!values[char]) throw new Error(`Characteristic ${char} is not readable`);
    return { value: bytesToBase64(values[char]) };
  }

  private async write(char: string, value: string) {
    if (!this.connected) throw new Error(`Device ${MOCK_ID} is not connected`);
    const data = Array.from(base64ToBytes(value));
    if (char === SETTINGS.CHARS.AUTH) return this.handleAuth(data);
    if (this.auth !== "established") return;

    switch (char) {
      case WINK.CHARS.DEFAULT_COMMAND:
        if (this.custom !== "idle") return;
        if (!(data[0] >= V.BOTH_UP && data[0] <= V.SLEEPY_EYE)) return this.log(E, "BLE", `Invalid headlight cmd: ${hex(data[0])}`);
        this.log(I, "BLE", `Command write: ${V[data[0]]}`);
        this.runCommand(data[0]);
        return;
      case WINK.CHARS.CUSTOM_COMMAND:
        if (data.length === 1 && data[0] === CANCEL_COMMAND_PAYLOAD) {
          this.log(D, "BLE", "Custom cmd cancellation requested");
          return this.cancel();
        }
        if (!this.validSequence(data)) return this.log(E, "BLE", `Custom cmd invalid (${data.length} bytes)`);
        if (this.custom !== "idle") return this.log(W, "BLE", "Custom cmd busy (already running)");
        this.log(I, "BLE", `Custom cmd accepted (len=${data[1]}, loop=${data[0]})`);
        this.runSequence(data);
        return;
      case SETTINGS.CHARS.CUSTOM_BUTTON: {
        const [pos, ...binding] = data;
        if (data.length < 2) return this.log(W, "BLE", `Invalid binding packet (size=${data.length})`);
        if (pos >= 8) return this.log(E, "BLE", `Invalid binding pos: ${pos}`);
        if (data.length === 2 && binding[0] === BINDING_DELETE_FLAG) return this.log(I, "BLE", `Delete binding at pos ${pos}`);
        if (!this.validBinding(binding, false)) return this.log(E, "BLE", `Binding validation failed at pos ${pos}`);
        return this.log(I, "BLE", `Set binding at pos ${pos} (${BindingType[binding[0]]})`);
      }
      case SETTINGS.CHARS.AUX_BUTTONS: {
        const [side, type, ...binding] = data;
        const name = side === 0 ? "AUX_ONE" : "AUX_TWO";
        if (data.length < 2) return this.log(E, "BLE", `Invalid aux packet (size=${data.length})`);
        if (side > 1) return this.log(E, "BLE", `Invalid aux side: ${side}`);
        if (data.length === 2 && type === BINDING_DELETE_FLAG) return this.log(I, "BLE", `Delete aux binding for ${name}`);
        if (type > 1 || !this.validBinding(binding, true)) return this.log(E, "BLE", `Aux validation failed for ${name}`);
        return this.log(I, "BLE", `Set aux ${name} (${type ? "MOMENTARY" : "LATCHING"}, ${BindingType[binding[0]]})`);
      }
      case SETTINGS.CHARS.GENERAL_SETTINGS:
        return this.handleSetting(data);
      case SETTINGS.CHARS.DEBUG:
        if (data.length === 1 && data[0] <= DebugLevel.VERBOSE) this.setDebugLevel(data[0]);
        return;
      case OTA.CHARS.SOFTWARE_STATUS:
        return this.handleOtaControl(data);
      case OTA.CHARS.OTA_COMMAND:
        return this.handleOtaChunk(data);
    }
  }

  private handleAuth(data: number[]) {
    if (this.auth === "none" || this.auth === "established") return;
    if (data.length === 1 && data[0] === AuthPacket.HELLO) {
      if (this.auth === "waitKey") return this.notify(SETTINGS.CHARS.AUTH, [AuthPacket.NEED_KEY]);
      this.auth = "waitEcho";
      return this.notify(SETTINGS.CHARS.AUTH, [AuthPacket.OFFER_KEY, ...this.activeKey]);
    }

    const matches =
      this.auth !== "offer" &&
      data.length === 1 + AUTH_KEY_LENGTH &&
      data[0] === AuthPacket.KEY_DATA &&
      this.activeKey.every((byte, i) => byte === data[i + 1]);
    if (!matches) return this.fail();

    if (this.auth === "waitEcho") this.key = this.activeKey;
    this.auth = "established";
    setTimeout(() => this.notify(SETTINGS.CHARS.AUTH, [AuthPacket.OK]), 10);
  }

  private handleSetting(data: number[]) {
    const [flag, a, b] = data;
    const size = data.length;
    const invalid = () => this.log(E, "SET", `Invalid ${SettingFlag[flag]} packet (size=${size})`);

    switch (flag) {
      case SettingFlag.CUSTOM_BUTTON_STATUS:
      case SettingFlag.AUX_STATUS:
      case SettingFlag.HEADLIGHT_BYPASS:
      case SettingFlag.ORIENTATION:
        if (size !== 2 || a > 1) return invalid();
        if (flag === SettingFlag.CUSTOM_BUTTON_STATUS) this.buttonStatus = a;
        if (flag === SettingFlag.ORIENTATION) this.setOrientation(a);
        return;
      case SettingFlag.CUSTOM_BUTTON_DELAY:
        if (size !== 3) return invalid();
        if ((a | (b << 8)) < 100 || (a | (b << 8)) > 1000) return this.log(E, "SET", `Custom button delay out of range: ${a | (b << 8)}ms`);
        this.buttonDelay = a | (b << 8);
        return;
      case SettingFlag.WAVE_DELAY:
        if (size !== 2 || a > 100) return invalid();
        this.waveDelay = a;
        return this.log(I, "CMD", `Wave delay set to ${a}`);
      case SettingFlag.SLEEPY_EYE:
        if (size !== 3 || a < 1 || a > 99 || b < 1 || b > 99) return invalid();
        this.sleepyTargets = [a, b];
        return this.log(D, "OUT", `Sleepy targets saved: L=${a}% R=${b}%`);
      case SettingFlag.LONG_TERM_SLEEP:
        if (size !== 1) return invalid();
        this.log(I, "SET", "Entering long-term sleep");
        // stays asleep until the app restarts, there is no retractor button to wake it
        this.asleep = true;
        return this.dropAfter(200);
      case SettingFlag.UNPAIR:
        if (size !== 1) return invalid();
        this.log(I, "SET", "Unpairing module");
        this.key = [];
        return this.dropAfter(200);
      case SettingFlag.RESET:
        if (size !== 1) return invalid();
        this.log(I, "SET", "Resetting module to factory defaults");
        this.key = [];
        this.buttonStatus = 1;
        this.buttonDelay = 500;
        this.moveTime = [DEFAULT_MOVE_TIME_MS, DEFAULT_MOVE_TIME_MS];
        this.sleepyTargets = [50, 50];
        this.waveDelay = 50;
        this.setOrientation(0);
        this.cancel();
        [V.BOTH_DOWN, V.LEFT_WINK, V.RIGHT_WINK, V.BOTH_BLINK].forEach((cmd) => this.runCommand(cmd));
        return this.dropAfter(300);
      default:
        return this.log(E, "SET", `Unknown general setting flag: ${hex(flag)}`);
    }
  }

  private setOrientation(orientation: number) {
    if (orientation !== this.orientation) {
      this.orientation = orientation;
      this.pos.reverse();
      this.lastDir.reverse();
      this.moveTime.reverse();
      this.notifyStatus();
      this.notify(SETTINGS.CHARS.GENERAL_SETTINGS, [SettingFlag.ORIENTATION, orientation]);
    }
    this.log(I, "SET", `Module orientation set to ${orientation ? "OUTSIDE" : "CABIN"}`);
  }

  private setDebugLevel(level: DebugLevel) {
    const wasNone = this.debugLevel === DebugLevel.NONE;
    this.debugLevel = level;
    if (level === DebugLevel.NONE) return;
    this.log(I, "DBG", `Debug level set to ${DebugLevel[level]}`);
    if (!wasNone) return;
    const [left, right] = this.moveTime;
    this.log(D, "DBG", `State: L=${this.pos[0]}% R=${this.pos[1]}% | Sleepy cfg: L=${this.sleepyTargets[0]}% R=${this.sleepyTargets[1]}%`);
    this.log(D, "DBG", `Cal: L(U=${left}ms D=${left}ms) R(U=${right}ms D=${right}ms) | Btn: en=${this.buttonStatus} delay=${this.buttonDelay}ms`);
  }

  // [looping, length, ...steps], steps are commands or [DELAY_PREFIX, delay LE]
  private validSequence(data: number[]) {
    const [looping, length] = data;
    if (data.length <= 2 || data.length > 2 + PAYLOAD_MAX || looping > 1) return false;
    if (length === 0 || length > data.length - 2 || length > MAX_CUSTOM_CMD_SEQUENCE_LENGTH) return false;
    let index = 2;
    for (let i = 0; i < length; i++) {
      if (data[index] === DELAY_PREFIX) {
        if (index + 2 >= data.length || (data[index + 1] | (data[index + 2] << 8)) === 0) return false;
        index += 3;
      } else if (data[index] >= V.BOTH_UP && data[index] <= V.SLEEPY_EYE) {
        index += 1;
      } else return false;
    }
    return index === data.length;
  }

  private validBinding([type, ...rest]: number[], allowSetting: boolean) {
    if (type === BindingType.BUILTIN) return rest.length === 1 && rest[0] >= V.BOTH_UP && rest[0] <= V.SLEEPY_EYE;
    if (type === BindingType.CUSTOM_SEQUENCE) return this.validSequence(rest);
    return allowSetting && type === BindingType.SETTING;
  }

  private handleOtaControl(data: number[]) {
    const [cmd] = data;

    if (cmd === OTAControlCommand.START) {
      const total = (data[1] | (data[2] << 8) | (data[3] << 16) | (data[4] << 24)) >>> 0;
      if (data.length !== 5 || total <= OTA_SIGNATURE_LEN + APP_DESC_LEN) {
        this.log(E, "OTA", `Invalid OTA size: ${total}`);
        return this.setOtaStatus(UpdatingStatus.ERROR_INVALID_SIZE);
      }
      this.cancel();
      this.ota = { total, received: 0, image: [] };
      this.log(I, "OTA", `OTA started (total=${total}B, fw=${total - OTA_SIGNATURE_LEN}B, part=ota_1)`);
      this.setOtaProgress(0);
      return this.setOtaStatus(UpdatingStatus.UPDATING);
    }

    if (cmd === OTAControlCommand.HALT) {
      this.log(W, "OTA", "OTA halted by client");
      this.ota = null;
      this.setOtaProgress(0);
      return this.setOtaStatus(UpdatingStatus.IDLE);
    }

    if (cmd === OTAControlCommand.DONE) {
      if (!this.ota) return this.log(E, "OTA", "OTA DONE received while not updating");
      const { total, received, image } = this.ota;
      this.ota = null;
      if (received !== total) {
        this.log(E, "OTA", `OTA size mismatch: expected ${total}, received ${received}`);
        return this.setOtaStatus(UpdatingStatus.ERROR_INVALID_SIZE);
      }

      // shortcut: signature is not verified, the new version is read from esp_app_desc_t at offset 48 of the image
      const version = String.fromCharCode(...image.slice(48, 80)).split("\0")[0].split(".").map(Number);
      this.log(I, "OTA", "OTA verified and flashed successfully! Rebooting in 3000ms");
      this.setOtaProgress(100);
      this.setOtaStatus(UpdatingStatus.SUCCESS);
      setTimeout(() => {
        if (version.length === 3 && version.every(Number.isInteger)) this.version = version;
        this.drop();
      }, 3000);
      return;
    }

    this.log(E, "OTA", `Unknown OTA control cmd: ${hex(cmd)}`);
  }

  private handleOtaChunk(data: number[]) {
    if (!this.ota) return;
    if (this.ota.received + data.length > this.ota.total) {
      this.log(E, "OTA", `OTA chunk overflow (${this.ota.received} + ${data.length} > ${this.ota.total})`);
      this.ota = null;
      return this.setOtaStatus(UpdatingStatus.ERROR_INVALID_SIZE);
    }

    if (this.ota.image.length < 80) this.ota.image.push(...data.slice(0, 80 - this.ota.image.length));
    this.ota.received += data.length;
    const progress = Math.floor((this.ota.received * 100) / this.ota.total);
    if (progress !== this.otaProgress) this.setOtaProgress(progress);
  }

  private setOtaStatus(status: UpdatingStatus) {
    this.otaStatus = status;
    this.notify(OTA.CHARS.SOFTWARE_STATUS, [status]);
  }

  private setOtaProgress(progress: number) {
    this.otaProgress = progress;
    this.notify(OTA.CHARS.SOFTWARE_UPDATING, [progress]);
  }

  private setBusy(busy: number) {
    if (this.busy === busy) return;
    this.busy = busy;
    this.notifyStatus();
  }

  private runCommand(cmd: number) {
    this.queued++;
    this.commands = this.commands.then(async () => {
      this.setBusy(1);
      this.log(I, "CMD", `Exec ${V[cmd]} (L=${this.pos[0]}% R=${this.pos[1]}%)`);
      await this.execute(cmd);
      this.log(D, "CMD", `Done ${V[cmd]} (L=${this.pos[0]}% R=${this.pos[1]}%)`);
      this.queued--;
      if (this.custom === "idle" && this.queued === 0) this.setBusy(0);
    });
    return this.commands;
  }

  private async runSequence(data: number[]) {
    const [looping, length] = data;
    const saved = this.snapshot();
    const wasSleepy = SIDES.some((side) => this.isSleepy(side));
    this.custom = "running";
    this.setBusy(1);
    this.log(I, "SEQ", `Sequence start (steps=${length}, loop=${looping}, sleepy=${+wasSleepy})`);

    if (wasSleepy) await this.runCommand(V.SLEEPY_EYE);
    do {
      for (let i = 0, index = 2; i < length && this.custom === "running"; i++) {
        if (data[index] === DELAY_PREFIX) {
          const delay = data[index + 1] | (data[index + 2] << 8);
          this.log(D, "SEQ", `Step ${i + 1}/${length}: DELAY ${delay}ms`);
          await new Promise<void>((resolve) => {
            this.stopDelay = () => resolve();
            setTimeout(resolve, delay);
          });
          index += 3;
        } else {
          this.log(D, "SEQ", `Step ${i + 1}/${length}: ${V[data[index]]}`);
          await this.runCommand(data[index]);
          index += 1;
        }
      }
      // lets a cancel write through when every step is a no-op
      await sleep(0);
    } while (looping && this.custom === "running");

    if (wasSleepy && !looping && this.custom === "running" && !SIDES.some((side) => this.isSleepy(side)))
      await this.restore(saved);

    const cancelled = this.custom !== "running";
    this.custom = "idle";
    if (this.queued === 0) this.setBusy(0);
    this.log(I, "SEQ", `Sequence ended (${cancelled ? "CANCELLED" : "COMPLETE"})`);
  }

  private cancel() {
    if (this.custom === "idle") return;
    this.custom = "stopping";
    this.stopDelay();
    this.log(W, "SEQ", "Sequence cancellation requested");
  }

  private execute(cmd: number) {
    switch (cmd) {
      case V.BOTH_UP: return this.both((side) => this.full(side, "UP"));
      case V.BOTH_DOWN: return this.both((side) => this.full(side, "DOWN"));
      case V.BOTH_BLINK: return this.both((side) => this.wink(side));
      case V.BOTH_BLINK_X2: return this.both((side) => this.wink(side)).then(() => this.both((side) => this.wink(side)));
      case V.LEFT_UP: return this.full(0, "UP");
      case V.LEFT_DOWN: return this.full(0, "DOWN");
      case V.LEFT_WINK: return this.wink(0);
      case V.LEFT_WINK_X2: return this.wink(0).then(() => this.wink(0));
      case V.RIGHT_UP: return this.full(1, "UP");
      case V.RIGHT_DOWN: return this.full(1, "DOWN");
      case V.RIGHT_WINK: return this.wink(1);
      case V.RIGHT_WINK_X2: return this.wink(1).then(() => this.wink(1));
      case V.LEFT_WAVE: return this.wave(0);
      case V.RIGHT_WAVE: return this.wave(1);
      case V.LEFT_RIGHT: return this.leftRight(0, 1);
      case V.LEFT_RIGHT_X2: return this.leftRight(0, 2);
      case V.RIGHT_LEFT: return this.leftRight(1, 1);
      case V.RIGHT_LEFT_X2: return this.leftRight(1, 2);
      case V.SLEEPY_EYE: return this.sleepyEye();
    }
  }

  // queued per side like the firmware output tasks, resolves when this move is done
  private move(side: number, target: Dir | number) {
    const run = async () => {
      const name = SIDE_NAMES[side];
      const from = this.pos[side];
      const partial = typeof target === "number";
      const dir: Dir | null = partial
        ? (from === DOWN ? "UP" : from === UP ? "DOWN" : null)
        : (from !== (target === "UP" ? UP : DOWN) ? target : null);
      if (!dir) return this.log(VERBOSE, "OUT", `${name} ${partial ? "PARTIAL" : target} -> NOP (at ${from}%)`);

      const to = partial ? target : dir === "UP" ? UP : DOWN;
      if (partial) {
        this.pos[side] = to;
        this.lastDir[side] = dir;
      }
      this.log(D, "OUT", partial ? `${name} PARTIAL ${dir}: ${from}% -> ${to}%` : `${name} FULL ${dir} from ${from}%`);
      // shortcut: linear timing instead of the firmware's linkage lookup tables
      await sleep((this.moveTime[side] * Math.abs(to - from)) / 100);
      this.pos[side] = to;
      this.lastDir[side] = dir;
      this.log(VERBOSE, "OUT", `${name} stopped -> pos=${to}%`);
      this.notifyStatus();
    };
    return (this.sides[side] = this.sides[side].then(run));
  }

  private both(fn: (side: number) => unknown) {
    return Promise.all(SIDES.map(fn));
  }

  private isSleepy(side: number, pos = this.pos) {
    return pos[side] !== UP && pos[side] !== DOWN;
  }

  private origin(side: number, snapshot = this.snapshot()) {
    if (!this.isSleepy(side, snapshot.pos)) return snapshot.pos[side];
    return snapshot.lastDir[side] === "UP" ? DOWN : UP;
  }

  private snapshot(): Snapshot {
    return { pos: [...this.pos], lastDir: [...this.lastDir] };
  }

  private full(side: number, dir: Dir) {
    if (this.isSleepy(side) && this.lastDir[side] !== dir) this.move(side, flip(dir));
    return this.move(side, dir);
  }

  private wink(side: number) {
    const from = this.pos[side];
    const last = this.lastDir[side];
    this.log(D, "CMD", `${SIDE_NAMES[side]} wink (sleepy=${+this.isSleepy(side)}, pos=${from}%, last=${last})`);
    if (!this.isSleepy(side)) {
      this.move(side, from === UP ? "DOWN" : "UP");
      return this.move(side, from === UP ? "UP" : "DOWN");
    }
    this.move(side, last);
    this.move(side, flip(last));
    return this.move(side, from);
  }

  private finishSleepy() {
    return this.both((side) => this.isSleepy(side) && this.move(side, this.lastDir[side]));
  }

  private async restore(saved: Snapshot) {
    const sleepy = SIDES.filter((side) => this.isSleepy(side, saved.pos));
    if (sleepy.length === 0) return;
    this.log(D, "CMD", `Restore sleepy -> L=${saved.pos[0]}% R=${saved.pos[1]}%`);
    await this.both((side) => this.move(side, this.origin(side, saved) === UP ? "UP" : "DOWN"));
    await this.both((side) => sleepy.includes(side) && this.move(side, saved.pos[side]));
  }

  private async wave(primary: number) {
    const saved = this.snapshot();
    const target = this.origin(primary);
    this.log(D, "CMD", `Pre-sync (${SIDE_NAMES[primary]} primary) -> target ${target}%`);
    await this.finishSleepy();
    await this.both((side) => this.move(side, target === UP ? "UP" : "DOWN"));

    const [out, back]: Dir[] = target === UP ? ["DOWN", "UP"] : ["UP", "DOWN"];
    this.move(primary, out);
    const lead = this.move(primary, back);
    await sleep((this.moveTime[primary] * this.waveDelay) / 100);
    this.move(1 - primary, out);
    await Promise.all([lead, this.move(1 - primary, back)]);
    await this.restore(saved);
  }

  private async leftRight(primary: number, pairs: number) {
    const saved = this.snapshot();
    await this.finishSleepy();
    const matched = this.pos[0] === this.pos[1];
    const origin = this.pos[primary];

    if (matched) await this.move(primary, origin === UP ? "DOWN" : "UP");
    for (let i = 0; i < pairs * 2; i++)
      await this.both((side) => this.move(side, this.pos[side] === UP ? "DOWN" : "UP"));
    if (matched) await this.move(primary, origin === UP ? "UP" : "DOWN");
    await this.restore(saved);
  }

  private async sleepyEye() {
    const sleepy = SIDES.filter((side) => this.isSleepy(side));
    if (sleepy.length === 0) {
      this.log(I, "CMD", `Entering sleepy eye -> L=${this.sleepyTargets[0]}% R=${this.sleepyTargets[1]}%`);
      return this.both((side) => this.move(side, this.sleepyTargets[side]));
    }
    this.log(I, "CMD", "Exiting sleepy eye");
    await this.finishSleepy();
    return this.both((side) => sleepy.includes(side) && this.move(side, flip(this.lastDir[side])));
  }
}