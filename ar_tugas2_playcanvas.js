var ArTugas2Playcanvas = pc.createScript('arTugas2Playcanvas');

ArTugas2Playcanvas.attributes.add('namaMahasiswa', { type: 'string', default: 'Felita Azzahra Ramadhani' });
ArTugas2Playcanvas.attributes.add('nimMahasiswa', { type: 'string', default: '42240184' });
ArTugas2Playcanvas.attributes.add('cloudEndpointUrl', {
    type: 'string',
    default: 'https://raw.githubusercontent.com/USERNAME/AR_Lanjut_Tugas2_42240184/main/cloud_status.json',
    title: 'Cloud JSON URL'
});

ArTugas2Playcanvas.prototype.initialize = function () {
    this._syncCount = 0;
    this._cube = this.app.root.findByName('VirtualCube') || this.app.root.findByName('Box');
    this._mat = null;
    if (this._cube && this._cube.render && this._cube.render.meshInstances.length > 0) {
        this._mat = this._cube.render.meshInstances[0].material.clone();
        this._cube.render.meshInstances[0].material = this._mat;
    }

    if (this.entity.camera) {
        this.entity.camera.clearColor = new pc.Color(0, 0, 0, 0);
    }

    this._startCameraFallback();
    this._buildHudAndButtons();
    this.syncCloud();
};

ArTugas2Playcanvas.prototype._startCameraFallback = function () {
    if (document.getElementById('ar-t2-cam-video')) return;
    var video = document.createElement('video');
    video.id = 'ar-t2-cam-video';
    video.setAttribute('autoplay', '');
    video.setAttribute('playsinline', '');
    video.muted = true;
    video.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1;';
    document.body.prepend(video);

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
            .then(function (stream) { video.srcObject = stream; })
            .catch(function () { console.warn('Kamera tidak tersedia, lanjut mode viewport.'); });
    }
};

ArTugas2Playcanvas.prototype._buildHudAndButtons = function () {
    var hud = document.getElementById('ar-t2-hud');
    if (!hud) {
        hud = document.createElement('div');
        hud.id = 'ar-t2-hud';
        hud.style.cssText =
            'position:fixed;top:8px;left:8px;right:8px;max-width:440px;z-index:9999;' +
            'background:rgba(15,23,42,0.88);color:#f8fafc;padding:9px 11px;border-radius:10px;' +
            'border:1px solid rgba(56,189,248,0.55);font-family:system-ui,sans-serif;font-size:11.5px;line-height:1.45;';
        hud.innerHTML =
            '<div id="t2-line-1" style="font-weight:700;color:#38bdf8;">TUGAS 2 AR (P4-P7) | ' + this.namaMahasiswa + ' (' + this.nimMahasiswa + ')</div>' +
            '<div id="t2-line-2">FPS: - | Cahaya: TERANG (1.30) | Pos: (0.00, 0.10, -1.20)m</div>' +
            '<div id="t2-line-3">IoT: AMAN (26.5C, 58%) | CONNECTING...</div>' +
            '<div id="t2-line-4">Info: Menyiapkan aplikasi...</div>';
        document.body.appendChild(hud);
    }

    var bar = document.getElementById('ar-t2-btn-bar');
    if (!bar) {
        bar = document.createElement('div');
        bar.id = 'ar-t2-btn-bar';
        bar.style.cssText =
            'position:fixed;bottom:10px;left:8px;right:8px;margin:0 auto;max-width:640px;z-index:9999;' +
            'display:flex;flex-wrap:wrap;gap:6px;justify-content:center;';
        document.body.appendChild(bar);
    }

    var self = this;
    var mk = function (id, txt, bg, fn) {
        var b = document.createElement('button');
        b.id = id;
        b.type = 'button';
        b.textContent = txt;
        b.style.cssText = 'padding:7px 10px;border:0;border-radius:999px;color:#fff;font-weight:700;font-size:11px;cursor:pointer;background:' + bg + ';';
        b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
        bar.appendChild(b);
    };

    mk('t2-btn-sync', 'Sync Cloud', '#2563eb', function () { self.syncCloud(); });
    mk('t2-btn-reset', 'Reset Posisi Kubus', '#475569', function () { self.resetCubeFront(); });
};

ArTugas2Playcanvas.prototype.setCubeColor = function (r, g, b) {
    if (this._mat) {
        this._mat.diffuse = new pc.Color(r, g, b);
        this._mat.update();
    }
};

ArTugas2Playcanvas.prototype.resetCubeFront = function () {
    if (!this._cube) return;
    var camPos = this.entity.getPosition();
    var fwd = this.entity.forward.clone().mulScalar(1.2);
    this._cube.setPosition(camPos.x + fwd.x, camPos.y + fwd.y, camPos.z + fwd.z);
    var l4 = document.getElementById('t2-line-4');
    if (l4) l4.textContent = 'Info: Posisi kubus di-reset tepat 1.2 m di depan kamera';
};

ArTugas2Playcanvas.prototype.syncCloud = function () {
    var self = this;
    var start = performance.now();
    var sep = this.cloudEndpointUrl.indexOf('?') !== -1 ? '&' : '?';

    fetch(this.cloudEndpointUrl + sep + 't=' + Date.now(), { cache: 'no-store' })
        .then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json();
        })
        .then(function (data) {
            var ms = Math.round(performance.now() - start);
            self._syncCount++;
            localStorage.setItem('t2_cloud_cache', JSON.stringify(data));
            self._applyCloudVisual(data, 'SYNC #' + self._syncCount + ' (' + ms + ' ms)');
        })
        .catch(function (err) {
            var cached = JSON.parse(localStorage.getItem('t2_cloud_cache') || 'null');
            if (cached) {
                self._applyCloudVisual(cached, 'OFFLINE CACHE');
            } else {
                var l3 = document.getElementById('t2-line-3');
                var l4 = document.getElementById('t2-line-4');
                if (l3) l3.textContent = 'IoT: - | OFFLINE CACHE';
                if (l4) l4.textContent = 'Info: Offline Cache aktif - ' + err.message;
            }
        });
};

ArTugas2Playcanvas.prototype._applyCloudVisual = function (data, syncLabel) {
    var st = (data.status_alarm || 'AMAN').toUpperCase();
    var suhu = (typeof data.suhu === 'number') ? data.suhu.toFixed(1) : '26.5';
    var hum = (typeof data.kelembapan === 'number') ? data.kelembapan : 58;

    if (st === 'DARURAT') this.setCubeColor(0.86, 0.15, 0.15);
    else if (st === 'SIAGA') this.setCubeColor(0.95, 0.55, 0.05);
    else this.setCubeColor(0.09, 0.72, 0.34);

    var l3 = document.getElementById('t2-line-3');
    var l4 = document.getElementById('t2-line-4');
    if (l3) l3.textContent = 'IoT: ' + st + ' (' + suhu + 'C, ' + hum + '%) | ' + syncLabel;
    if (l4) l4.textContent = 'Info: ' + (data.pesan || 'Data cloud dimuat');
};