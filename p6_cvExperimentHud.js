var P6CvExperimentHud = pc.createScript('p6CvExperimentHud');

P6CvExperimentHud.attributes.add('directionalLight', { type: 'entity', title: 'Directional Light' });

P6CvExperimentHud.prototype.initialize = function () {
    this._isDim = false;
    this._fpsMin = 999;
    this._deltaAvg = 0.016;
    this._cube = this.app.root.findByName('VirtualCube') || this.app.root.findByName('Box');

    var bar = document.getElementById('ar-t2-btn-bar');
    if (!bar) return;

    var self = this;
    var btn = document.createElement('button');
    btn.id = 'p6-btn-light';
    btn.type = 'button';
    btn.textContent = 'Uji Cahaya Redup';
    btn.style.cssText = 'padding:7px 10px;border:0;border-radius:999px;color:#fff;font-weight:700;font-size:11px;cursor:pointer;background:#7c3aed;';
    btn.addEventListener('click', function (e) {
        e.stopPropagation();
        self.toggleLight();
    });
    bar.appendChild(btn);
};

P6CvExperimentHud.prototype.toggleLight = function () {
    this._isDim = !this._isDim;
    this._fpsMin = 999; // Reset FPS Min otomatis

    var intensity = this._isDim ? 0.35 : 1.30;
    if (this.directionalLight && this.directionalLight.light) {
        this.directionalLight.light.intensity = intensity;
        this.directionalLight.light.color = this._isDim
            ? new pc.Color(0.55, 0.65, 0.90)
            : new pc.Color(1.0, 0.98, 0.92);
    }

    var l4 = document.getElementById('t2-line-4');
    if (l4) l4.textContent = 'Info: Mode Cahaya ' + (this._isDim ? 'REDUP (0.35)' : 'TERANG (1.30)') + ' - FPS Min direset';
};

P6CvExperimentHud.prototype.update = function (dt) {
    this._deltaAvg += (dt - this._deltaAvg) * 0.1;
    var fps = this._deltaAvg > 0 ? (1.0 / this._deltaAvg) : 0;
    if (fps > 1 && fps < this._fpsMin) this._fpsMin = fps;

    var p = this._cube ? this._cube.getPosition() : new pc.Vec3(0, 0, -1.2);
    var l2 = document.getElementById('t2-line-2');
    if (l2) {
        var mode = this._isDim ? 'REDUP (0.35)' : 'TERANG (1.30)';
        var minTxt = this._fpsMin < 999 ? Math.round(this._fpsMin) : Math.round(fps);
        l2.textContent = 'FPS: ' + Math.round(fps) + ' (Min ' + minTxt + ') | Cahaya: ' + mode +
            ' | Pos: (' + p.x.toFixed(2) + ',' + p.y.toFixed(2) + ',' + p.z.toFixed(2) + ')m';
    }
};