var P5IotTelemetry = pc.createScript('p5IotTelemetry');

P5IotTelemetry.prototype.initialize = function () {
    this._stage = 0;
    this._states = [
        { label: 'AMAN', suhu: 26.5, hum: 58, rgb: [0.09, 0.72, 0.34] },
        { label: 'SIAGA', suhu: 33.8, hum: 67, rgb: [0.95, 0.55, 0.05] },
        { label: 'DARURAT', suhu: 41.2, hum: 74, rgb: [0.86, 0.15, 0.15] }
    ];

    var bar = document.getElementById('ar-t2-btn-bar');
    if (!bar) return;

    var self = this;
    var btn = document.createElement('button');
    btn.id = 'p5-btn-iot';
    btn.type = 'button';
    btn.textContent = 'Ganti Status IoT';
    btn.style.cssText = 'padding:7px 10px;border:0;border-radius:999px;color:#fff;font-weight:700;font-size:11px;cursor:pointer;background:#ea580c;';
    btn.addEventListener('click', function (e) {
        e.stopPropagation();
        self.cycleIoT();
    });
    bar.appendChild(btn);
};

P5IotTelemetry.prototype.cycleIoT = function () {
    this._stage = (this._stage + 1) % this._states.length;
    var s = this._states[this._stage];
    var main = this.entity.script ? this.entity.script.arTugas2Playcanvas : null;
    if (main) main.setCubeColor(s.rgb[0], s.rgb[1], s.rgb[2]);

    var l3 = document.getElementById('t2-line-3');
    var l4 = document.getElementById('t2-line-4');
    if (l3) l3.textContent = 'IoT: ' + s.label + ' (' + s.suhu.toFixed(1) + 'C, ' + s.hum + '%) | SIMULATOR LOKAL';
    if (l4) l4.textContent = 'Info: Simulasi sensor beralih ke ' + s.label + ' (' + s.suhu.toFixed(1) + 'C, ' + s.hum + '%)';
};