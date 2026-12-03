import {positionStick} from './stick-layout.js';

export class LayoutEditor {
  constructor(dialog, handle, layout, onEnd) {
    Object.assign(this, {dialog, handle, layout, onEnd});
    this.pointer = null;
    handle.addEventListener('pointerdown', e => {
      if (this.pointer !== null || e.button !== 0) return;
      e.preventDefault();
      this.pointer = e.pointerId;
      this.offset = {x: this.center.x - e.clientX, y: this.center.y - e.clientY};
      try { handle.setPointerCapture(e.pointerId); } catch {}
    });
    handle.addEventListener('pointermove', e => {
      if (this.pointer === e.pointerId) this.move({x: e.clientX + this.offset.x, y: e.clientY + this.offset.y});
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      handle.addEventListener(event, e => { if (this.pointer === e.pointerId) this.pointer = null; });
    }
    handle.addEventListener('keydown', e => {
      const offset = {ArrowUp:[0,-1], ArrowDown:[0,1], ArrowLeft:[-1,0], ArrowRight:[1,0]}[e.key];
      if(!offset)return;
      e.preventDefault();
      this.move({x:this.center.x + 10*offset[0], y:this.center.y + 10*offset[1]});
    });
    dialog.addEventListener('cancel', e => { e.preventDefault(); this.end(false); });
    dialog.querySelector('#layout-default').onclick = () => this.move(layout.home);
    dialog.querySelector('#layout-save').onclick = () => this.end(true);
    dialog.querySelector('#layout-cancel').onclick = () => this.end(false);
  }
  open() {
    this.layout.measure();
    this.dialog.showModal();
    this.move(this.layout.storedCenter());
  }
  resize() {
    if(!this.dialog.open)return;
    this.move({x:this.relative.x*this.layout.width, y:this.relative.y*this.layout.height});
  }
  move(point) {
    this.center = this.layout.fit(point);
    this.relative = this.layout.normalized(this.center);
    positionStick(this.handle, this.center, this.layout.radius);
    // Keep the editor toolbar reachable if a saved position would sit underneath it.
    const toolbar=this.dialog.querySelector('.layout-tools');
    const conflict=Math.abs(this.center.x-this.layout.width/2)<toolbar.offsetWidth/2+this.layout.radius &&
      this.center.y<this.layout.height*.2+toolbar.offsetHeight+this.layout.radius;
    toolbar.style.top=conflict?'auto':'';
    toolbar.style.bottom=conflict?'10px':'';
  }
  end(save) {
    this.pointer = null;
    this.dialog.close();
    this.onEnd(save ? this.relative : null);
  }
}
