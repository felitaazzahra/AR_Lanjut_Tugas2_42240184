// FILE: Assets/scripts/p7_uxFallbackController.js
// MODUL PRAKTIKUM P7 - Ergonomi Thumb Zone, Kunci Skala 1:1, Toggle Plane, & Mode 3D Orbit
// Pasang pada Entity "Camera" (melanjutkan proyek PlayCanvas P4-P6).

var P7UxFallbackController = pc.createScript('p7UxFallbackController');

P7UxFallbackController.attributes.add('lockScaleOneToOne', {
    type: 'boolean',
    default: true,
    title: 'Kunci Skala 1:1 (Furnitur/Lab)'
});

P7UxFallbackController.prototype.initialize = function () {
    this._scaleLocked = this.lockScaleOneToOne !== false;
    this._curScale = 0.25;
    this._isOrbitMode = false;
    this._cube = this.app.root.findByName('VirtualCube') || this.app.root.findByName('Box');
    this._plane = this.app.root.findByName('Plane');

    this._orbitDragging = false;
    this._orbitLastX = 0;
    this._orbitLastY = 0;
    this._orbitYaw = 0;
    this._orbitPitch = 15;
    this._orbitRadius = 1.6;

    this._buildDockUi();
    this._bindOrbitMouse();

    var self = this;
    this._onDestroy = function () {
        if (self._uxRow) self._uxRow.remove();
        if (self._btnLock) self._btnLock.remove();
        if (self._btnZoom) self._btnZoom.remove();
        if (self._btnOrbit) self._btnOrbit.remove();
        if (self._btnPlane) self._btnPlane.remove();
        if (self._onPointerDown) window.removeEventListener('pointerdown', self._onPointerDown);
        if (self._onPointerMove) window.removeEventListener('pointermove', self._onPointerMove);
        if (self._onPointerUp) window.removeEventListener('pointerup', self._onPointerUp);
    };

    if (this.on) {
        this.on('destroy', this._onDestroy);
    }
};

P7UxFallbackController.prototype._getOrCreateContainers = function () {
    var hud = document.getElementById('ar-t2-hud');
    if (!hud) {
        hud = document.createElement('div');
        hud.id = 'ar-t2-hud';
        hud.style.cssText =
            'position:fixed;top:8px;left:8px;right:8px;max-width:440px;z-index:9999;pointer-events:auto;' +
            'background:rgba(15,23,42,0.88);color:#f8fafc;padding:9px 11px;border-radius:10px;' +
            'border:1px solid rgba(56,189,248,0.55);font-family:system-ui,sans-serif;font-size:11.5px;line-height:1.4;';
        document.body.appendChild(hud);
    }

    var bar = document.getElementById('ar-t2-btn-bar');
    if (!bar) {
        bar = document.createElement('div');
        bar.id = 'ar-t2-btn-bar';
        bar.style.cssText =
            'position:fixed;bottom:10px;left:8px;right:8px;margin:0 auto;max-width:720px;z-index:9999;' +
            'display:flex;flex-wrap:wrap;gap:6px;justify-content:center;pointer-events:auto;';
        document.body.appendChild(bar);
    }

    return { hud: hud, bar: bar };
};

P7UxFallbackController.prototype._buildDockUi = function () {
    var box = this._getOrCreateContainers();

    var prevRow = document.getElementById('p7-ux-line');
    if (prevRow) prevRow.remove();

    var row = document.createElement('div');
    row.id = 'p7-ux-line';
    row.style.cssText = 'margin-top:4px;padding-top:4px;border-top:1px solid rgba(148,163,184,0.28);color:#a5b4fc;font-weight:600;';
    box.hud.appendChild(row);
    this._uxRow = row;

    var self = this;
    var mk = function (id, txt, bg, fn) {
        var old = document.getElementById(id);
        if (old) old.remove();
        var b = document.createElement('button');
        b.id = id;
        b.type = 'button';
        b.textContent = txt;
        b.style.cssText = 'padding:7px 10px;border:0;border-radius:999px;color:#fff;font-weight:700;font-size:11px;cursor:pointer;background:' + bg + ';';
        b.addEventListener('click', function (e) {
            e.stopPropagation();
            fn();
        });
        box.bar.appendChild(b);
        return b;
    };

    this._btnLock = mk('p7-btn-lock', 'P7: Skala TERKUNCI', '#4f46e5', function () { self.toggleScaleLock(); });
    this._btnZoom = mk('p7-btn-zoom', 'P7: Uji +Skala', '#0284c7', function () { self.testScaleChange(); });
    this._btnOrbit = mk('p7-btn-orbit', 'P7: Mode 3D Orbit', '#0d9488', function () { self.toggleOrbit3d(); });
    this._btnPlane = mk('p7-btn-plane', 'Plane: OFF', '#334155', function () { self.togglePlane(); });

    if (this._cube) {
        this._cube.setLocalScale(this._curScale, this._curScale, this._curScale);
    }
    this._syncPlaneButton();
    this._renderState();
};

P7UxFallbackController.prototype._syncPlaneButton = function () {
    if (!this._btnPlane) return;
    var active = !!(this._plane && this._plane.enabled);
    this._btnPlane.textContent = active ? 'Plane: ON' : 'Plane: OFF';
    this._btnPlane.style.background = active ? '#1d4ed8' : '#334155';
};

P7UxFallbackController.prototype.togglePlane = function () {
    if (!this._plane) {
        this._renderState('Entity Plane tidak ditemukan');
        return;
    }
    var nextState = !this._plane.enabled;
    if (nextState) {
        this._plane.setLocalScale(0.9, 1, 0.9);
        this._plane.setPosition(0, -0.35, -1.2);
    }
    this._plane.enabled = nextState;
    this._syncPlaneButton();
    this._renderState(nextState ? 'Alas Plane dinyalakan' : 'Alas Plane dimatikan');
};

P7UxFallbackController.prototype.toggleScaleLock = function () {
    this._scaleLocked = !this._scaleLocked;
    if (this._scaleLocked) {
        this._curScale = 0.25;
        if (this._cube) this._cube.setLocalScale(0.25, 0.25, 0.25);
    }
    this._renderState();
};

P7UxFallbackController.prototype.testScaleChange = function () {
    if (this._scaleLocked) {
        this._renderState('DITOLAK (Skala 1:1 Terkunci)');
        return;
    }
    this._curScale = (Math.abs(this._curScale - 0.36) < 0.02) ? 0.25 : 0.36;
    if (this._cube) this._cube.setLocalScale(this._curScale, this._curScale, this._curScale);
    this._renderState('Diubah ke ' + this._curScale.toFixed(2) + ' m');
};

P7UxFallbackController.prototype._updateOrbitCamera = function () {
    if (!this._isOrbitMode || !this._cube || !this.entity) return;
    var target = this._cube.getPosition();
    var radYaw = this._orbitYaw * Math.PI / 180;
    var radPitch = this._orbitPitch * Math.PI / 180;
    var x = target.x + this._orbitRadius * Math.cos(radPitch) * Math.sin(radYaw);
    var y = target.y + this._orbitRadius * Math.sin(radPitch);
    var z = target.z + this._orbitRadius * Math.cos(radPitch) * Math.cos(radYaw);
    this.entity.setPosition(x, y, z);
    this.entity.lookAt(target);
};

P7UxFallbackController.prototype._bindOrbitMouse = function () {
    var self = this;

    this._onPointerDown = function (e) {
        if (!self._isOrbitMode) return;
        if (e.target && e.target.closest && e.target.closest('#ar-t2-btn-bar, #ar-t2-hud')) return;
        self._orbitDragging = true;
        self._orbitLastX = e.clientX;
        self._orbitLastY = e.clientY;
    };

    this._onPointerMove = function (e) {
        if (!self._orbitDragging || !self._isOrbitMode) return;
        var dx = e.clientX - self._orbitLastX;
        var dy = e.clientY - self._orbitLastY;
        self._orbitLastX = e.clientX;
        self._orbitLastY = e.clientY;
        self._orbitYaw -= dx * 0.4;
        self._orbitPitch = Math.max(-75, Math.min(75, self._orbitPitch + dy * 0.35));
        self._updateOrbitCamera();
    };

    this._onPointerUp = function () {
        self._orbitDragging = false;
    };

    window.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
};

P7UxFallbackController.prototype.toggleOrbit3d = function () {
    this._isOrbitMode = !this._isOrbitMode;

    var vid = document.getElementById('ar-t2-cam-video') || document.getElementById('p1-cam-video');
    if (this._isOrbitMode && vid) {
        if (vid.srcObject && vid.srcObject.getTracks) {
            var tracks = vid.srcObject.getTracks();
            for (var i = 0; i < tracks.length; i++) tracks[i].stop();
        }
        vid.remove();
    }

    if (this.entity && this.entity.camera) {
        this.entity.camera.clearColor = this._isOrbitMode
            ? new pc.Color(0.94, 0.97, 1.0, 1.0)
            : new pc.Color(0, 0, 0, 0);
    }

    if (this._plane) {
        this._plane.setLocalScale(0.9, 1, 0.9);
        this._plane.setPosition(0, -0.35, -1.2);
        this._plane.enabled = this._isOrbitMode;
        this._syncPlaneButton();
    }

    if (this._btnOrbit) {
        this._btnOrbit.textContent = this._isOrbitMode ? 'P7: Mode 3D AKTIF' : 'P7: Mode 3D Orbit';
        this._btnOrbit.style.background = this._isOrbitMode ? '#16a34a' : '#0d9488';
    }

    if (this._isOrbitMode) {
        this._orbitYaw = 0;
        this._orbitPitch = 15;
        this._updateOrbitCamera();
    } else if (this.entity) {
        this._orbitDragging = false;
        this.entity.setPosition(0, 0, 0);
        this.entity.setEulerAngles(0, 0, 0);
    }

    this._renderState(this._isOrbitMode ? 'Mode 3D Orbit Aktif (Kamera Mati, Drag Mouse)' : 'Siap Mode Kamera AR');
};

P7UxFallbackController.prototype._renderState = function (note) {
    if (!this._uxRow) return;
    var lockText = this._scaleLocked
        ? 'TERKUNCI 1:1 (' + this._curScale.toFixed(2) + 'm)'
        : 'BEBAS (' + this._curScale.toFixed(2) + 'm)';
    if (this._btnLock) this._btnLock.textContent = this._scaleLocked ? 'P7: Skala TERKUNCI' : 'P7: Skala BEBAS';
    this._uxRow.textContent = 'P7 UX: ' + lockText + ' | ' + (note || 'Privasi kamera lokal & fallback siap');
};