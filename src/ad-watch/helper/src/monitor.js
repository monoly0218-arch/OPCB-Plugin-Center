const BOARDS = ["plans", "home"];
const RANGE = { plans: [5, 10], home: [15, 20] };
function interval(board, random = Math.random) {
  const [min, max] = RANGE[board];
  return (min * 60 + Math.floor(random() * ((max - min) * 60 + 1))) * 1000;
}

// One timer for two independent deadlines. Never queue missed rounds after sleep or verification.
class Monitor {
  constructor({ read, accept, changed, notify, verify, note, now = Date.now, random = Math.random }) {
    Object.assign(this, { read, accept, changed, notify, verify, note, now, random });
    this.due = { plans: 0, home: 0 };
    this.errors = {};
    this.active = null;
    this.challenge = null;
    this.recovering = false;
  }
  state() {
    const nextBoard = this.due.plans <= this.due.home ? "plans" : "home";
    const err = this.challenge?.error || Object.values(this.errors).find(e => e.login)
      || this.errors.plans || this.errors.home || null;
    return { err, errors: { ...this.errors }, busy: !!this.active, active: this.active,
      recovering: this.recovering, nextBoard, next: this.active ? null : this.due[nextBoard],
      due: { ...this.due } };
  }
  schedule() {
    const next = this.state().next;
    this.timer = setTimeout(() => this.tick(), Math.max(0, next - this.now()));
    this.changed();
  }
  retryAfterHuman() {
    if (this.challenge && this.now() - this.challenge.error.t >= 15000) {
      this.challenge.confirmed = true;
    }
  }
  async tick(manual = false) {
    if (this.active) {
      if (this.challenge) this.challenge.focus();
      return;
    }
    clearTimeout(this.timer);
    if (manual) {
      const failed = BOARDS.filter(b => this.errors[b]);
      for (const b of failed.length ? failed : BOARDS) this.due[b] = 0;
    }
    const board = this.state().nextBoard;
    if (this.due[board] > this.now()) return this.schedule();
    this.active = board;
    try {
      this.changed();
      for (;;) {
        try {
          const value = await this.read(board);
          this.accept(board, value, this.now());
          delete this.errors[board];
          if (this.recovering) this.note("验证后已读到新数据，继续监控");
          break;
        } catch (e) {
          if (!e.captcha) throw e;
          const error = { board, msg: e.message, captcha: true, t: this.now() };
          this.errors[board] = error;
          this.challenge = { error, focus: () => e.w && !e.w.isDestroyed() && e.w.show() };
          this.recovering = false;
          this.note("千川需要人工验证，两个看板暂停刷新");
          this.changed();
          this.notify(error);
          await this.verify(e.w, () => this.challenge.confirmed);
          this.challenge = null;
          this.recovering = true;
          delete this.errors[board];
          this.changed();
          // Only the interrupted board is retried. A new challenge requires another human check.
        }
      }
    } catch (e) {
      const error = { board, msg: e.message, login: !!e.login, t: this.now() };
      this.errors[board] = error;
      if (this.recovering) this.note("验证后未读到新数据，已保留上次结果");
      this.notify(error);
    } finally {
      this.active = null;
      this.challenge = null;
      this.recovering = false;
      this.due[board] = this.now() + interval(board, this.random);
      this.schedule();
    }
  }
}
module.exports = { Monitor, interval };
