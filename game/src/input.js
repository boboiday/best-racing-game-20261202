// Keyboard and mouse input: arrows/WASD to drive, Space handbrake, P pause,
// M mute, R restart. Clicks land on canvas buttons and focus the canvas.
export class Input {
  constructor(canvas) {
    this.up = false;
    this.down = false;
    this.left = false;
    this.right = false;
    this.handbrake = false;
    this.keys = new Set();
    this.clickQueue = [];
    this.onPause = null;
    this.onMute = null;
    this.onRestart = null;
    this.onAnyKey = null;
    canvas.tabIndex = 0;
    canvas.addEventListener('keydown', (e) => this.handleKey(e, true));
    canvas.addEventListener('keyup', (e) => this.handleKey(e, false));
    canvas.addEventListener('mousedown', (e) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      this.clickQueue.push({
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      });
      canvas.focus();
    });
    // Also listen on the window so keys work even before the first click.
    window.addEventListener('keydown', (e) => this.handleKey(e, true));
    window.addEventListener('keyup', (e) => this.handleKey(e, false));
  }

  handleKey(e, down) {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }
    if (down && !e.repeat) {
      if (k === 'p' && this.onPause) this.onPause();
      if (k === 'm' && this.onMute) this.onMute();
      if (k === 'r' && this.onRestart) this.onRestart();
      if (this.onAnyKey) this.onAnyKey(k);
    }
    if (down) this.keys.add(k);
    else this.keys.delete(k);
    this.up = this.keys.has('arrowup') || this.keys.has('w');
    this.down = this.keys.has('arrowdown') || this.keys.has('s');
    this.left = this.keys.has('arrowleft') || this.keys.has('a');
    this.right = this.keys.has('arrowright') || this.keys.has('d');
    this.handbrake = this.keys.has(' ');
  }

  takeClicks() {
    const clicks = this.clickQueue;
    this.clickQueue = [];
    return clicks;
  }
}
