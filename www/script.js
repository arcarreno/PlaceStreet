
const BUSINESS_TYPES = {
    "cafeteria": { label: "Cafetería", osm: 'amenity="cafe"', color: "#ff9f43", tipo: 0 },
    "restaurant": { label: "Restaurante", osm: 'amenity="restaurant"', color: "#ee5253", tipo: 1 },
    "fast_food": { label: "Comida Rápida", osm: 'amenity="fast_food"', color: "#ff6b6b", tipo: 2 },
    "bar": { label: "Bar / Pub", osm: 'amenity="bar"', color: "#82589F", tipo: 3 },
    "supermarket": { label: "Supermercado", osm: 'shop="supermarket"', color: "#2ecc71", tipo: 4 },
    "pharmacy": { label: "Farmacia", osm: 'amenity="pharmacy"', color: "#ef5777", tipo: 5 },
    "clothes": { label: "Tienda de Ropa", osm: "shop=\"clothes\"", color: "#f368e0", tipo: 6 },
    "shoes": { label: "Zapatería", osm: "shop=\"shoes\"", color: "#ff9ff3", tipo: 7 },
    "electronics": { label: "Electrónica", osm: "shop=\"electronics\"", color: "#54a0ff", tipo: 8 },
    "bank": { label: "Banco", osm: 'amenity="bank"', color: "#0abde3", tipo: 9 },
    "hairdresser": { label: "Peluquería", osm: "shop=\"hairdresser\"", color: "#5f27cd", tipo: 10 },
    "bakery": { label: "Panadería", osm: "shop=\"bakery\"", color: "#e1b12c", tipo: 11 },
    "gym": { label: "Gimnasio", osm: "leisure=\"fitness_centre\"", color: "#222f3e", tipo: 12 },
    "hotel": { label: "Hotel", osm: "tourism=\"hotel\"", color: "#48dbfb", tipo: 13 },
    "books": { label: "Librería", osm: "shop=\"books\"", color: "#8395a7", tipo: 14 },
    "florist": { label: "Florería", osm: "shop=\"florist\"", color: "#1dd1a1", tipo: 15 },
    "jewelry": { label: "Joyería", osm: "shop=\"jewelry\"", color: "#feca57", tipo: 16 },
    "hardware": { label: "Ferretería", osm: "shop=\"hardware\"", color: "#576574", tipo: 17 },
    "pet_shop": { label: "Tienda Mascotas", osm: "shop=\"pet\"", color: "#ff6b6b", tipo: 18 },
    "convenience": { label: "Tienda Conveniencia", osm: "shop=\"convenience\"", color: "#10ac84", tipo: 19 },
    "car_repair": { label: "Taller Mecánico", osm: "shop=\"car_repair\"", color: "#341f97", tipo: 20 },
    "laundry": { label: "Lavandería", osm: "shop=\"laundry\"", color: "#00d2d3", tipo: 21 },
    "cinema": { label: "Cine", osm: 'amenity="cinema"', color: "#5f27cd", tipo: 22 },
    "hospital": { label: "Clínica/Hospital", osm: 'amenity="hospital"', color: "#ff4757", tipo: 23 },
    "school": { label: "Escuela Privada", osm: 'amenity="school"', color: "#2e86de", tipo: 24 }
};

const COORDS_PUEBLA = [19.005245246158637, -98.20444016231708];
let userLocation = null;
let locationRequested = false;

let lastStats = { competencia: 0, estudiantes: 0, oficinas: 0, trafico: 0, viabilityScore: 50 };
let lastCompetenciaList = [];
let lastAISummary = '';

function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function haversineMeters(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return Math.round(6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

// ==========================================
// 2. MOTOR TIERRA (Login - Three.js)
// ==========================================
const earthEngine = {
    scene: null, camera: null, renderer: null, earth: null, stars: null,

    init: () => {
        const container = document.getElementById('earth-canvas-login');
        if (!container) return;
        earthEngine.scene = new THREE.Scene();
        const isMobile = window.innerWidth <= 600;
        earthEngine.camera = new THREE.PerspectiveCamera(isMobile ? 55 : 45, window.innerWidth / window.innerHeight, 0.1, 100);
        earthEngine.camera.position.z = isMobile ? 3.5 : 2.8;
        earthEngine.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        earthEngine.renderer.setSize(window.innerWidth, window.innerHeight);
        container.appendChild(earthEngine.renderer.domElement);

        new THREE.TextureLoader().load('models/Tierra.png', (tex) => {
            earthEngine.earth = new THREE.Mesh(
                new THREE.SphereGeometry(1.2, 64, 64),
                new THREE.MeshPhongMaterial({ map: tex, shininess: 25 })
            );
            earthEngine.scene.add(earthEngine.earth);
        });

        earthEngine.createStars();

        earthEngine.scene.add(new THREE.AmbientLight(0xffffff, 0.5));
        const dl = new THREE.DirectionalLight(0xffffff, 0.8);
        dl.position.set(5, 3, 5);
        earthEngine.scene.add(dl);
        window.addEventListener('resize', earthEngine.onResize);
        earthEngine.animate();
    },

    createStars: () => {
        const starsGeometry = new THREE.BufferGeometry();
        const starCount = 800;
        const positions = new Float32Array(starCount * 3);
        const sizes = new Float32Array(starCount);

        for (let i = 0; i < starCount; i++) {
            const radius = 3 + Math.random() * 8;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);

            positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = radius * Math.cos(phi);
            sizes[i] = Math.random() * 2 + 0.5;
        }

        starsGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        starsGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

        const starsMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.03,
            transparent: true,
            opacity: 0.8,
            sizeAttenuation: true
        });

        earthEngine.stars = new THREE.Points(starsGeometry, starsMaterial);
        earthEngine.scene.add(earthEngine.stars);
    },

    onResize: () => {
        if (!earthEngine.renderer) return;
        earthEngine.camera.aspect = window.innerWidth / window.innerHeight;
        earthEngine.camera.updateProjectionMatrix();
        earthEngine.renderer.setSize(window.innerWidth, window.innerHeight);
    },

    animate: () => {
        requestAnimationFrame(earthEngine.animate);
        if (earthEngine.earth) earthEngine.earth.rotation.y += 0.003;
        if (earthEngine.stars) earthEngine.stars.rotation.y += 0.0005;
        if (earthEngine.renderer) earthEngine.renderer.render(earthEngine.scene, earthEngine.camera);
    }
};

// ==========================================
// 3. AUTENTICACIÓN
// ==========================================
const authSystem = {
    currentMode: 'login',

    init: () => {
        earthEngine.init();
    },

    openWelcomePanel: (mode = 'login') => {
        authSystem.currentMode = mode;
        const panel = document.getElementById('welcome-panel');
        if (!panel) return;
        panel.classList.remove('d-none');

        const titleEl = document.getElementById('welcome-title');
        const submitBtn = document.getElementById('welcome-submit');
        const signupFields = document.querySelectorAll('.signup-field');

        if (mode === 'signup') {
            if (titleEl) titleEl.textContent = 'Crea tu cuenta';
            if (submitBtn) submitBtn.innerHTML = '<i class="fas fa-user-plus me-1"></i> CREAR CUENTA';
            signupFields.forEach(el => el.classList.remove('d-none'));
            document.getElementById('welcome-nombre').required = true;
            document.getElementById('welcome-edad').required = true;
        } else {
            if (titleEl) titleEl.textContent = 'Inicia sesión';
            if (submitBtn) submitBtn.innerHTML = '<i class="fas fa-sign-in-alt me-1"></i> ENTRAR';
            signupFields.forEach(el => el.classList.add('d-none'));
            document.getElementById('welcome-nombre').required = false;
            document.getElementById('welcome-edad').required = false;
        }
    },

    closeWelcomePanel: () => {
        document.getElementById('welcome-panel').classList.add('d-none');
    },

    submitWelcome: async (e) => {
        e.preventDefault();

        const SUPABASE_URL = 'https://eujivosmofakdiptzece.supabase.co';
        const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV1aml2b3Ntb2Zha2RpcHR6ZWNlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE5Nzc2NTEsImV4cCI6MjA4NzU1MzY1MX0.6GqqBFMHglmzjZnwQfDLB_x6LIzPbx5XDg2lthkYpio';
        const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

        const mode = authSystem.currentMode || 'login';
        const nombre = (document.getElementById('welcome-nombre')?.value || '').trim();
        const edadVal = document.getElementById('welcome-edad')?.value;
        const edad = edadVal ? parseInt(edadVal) : null;
        const usuario = document.getElementById('welcome-usuario').value.trim();
        const password = document.getElementById('welcome-password').value;

        const showErr = (txt) => {
            const el = document.getElementById('welcome-msg');
            if (el) { el.textContent = txt; el.classList.remove('d-none'); }
        };

        if (mode === 'signup') {
            if (nombre.length < 2) { showErr("Nombre mínimo 2 caracteres"); return; }
            if (edad === null || edad < 18 || edad > 120) { showErr("Edad entre 18 y 120"); return; }
        }
        if (usuario.length < 3) { showErr("Usuario mínimo 3 caracteres"); return; }
        if (password.length < 3) { showErr("Contraseña mínimo 3 caracteres"); return; }

        const wm = document.getElementById('welcome-msg');
        if (wm) wm.classList.add('d-none');

        const submitBtn = document.getElementById('welcome-submit');
        if (submitBtn) { submitBtn.disabled = true; submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i> Conectando...'; }

        try {
            if (mode === 'login') {
                const { data, error } = await supabase
                    .from('usuarios').select('*')
                    .eq('usuario', usuario).eq('password', password).single();
                if (error || !data) { showErr('Usuario o contraseña incorrectos'); return; }
                localStorage.setItem('geoUser', usuario);
                localStorage.setItem('geoUserData', JSON.stringify({ nombre: data.nombre || '', edad: data.edad || 0 }));
            } else {
                const { data: existing } = await supabase
                    .from('usuarios').select('*').eq('usuario', usuario).single();
                if (existing) { showErr('Este usuario ya existe'); return; }
                const { data, error } = await supabase
                    .from('usuarios').insert([{ usuario, password, nombre, edad }])
                    .select().single();
                if (error) { showErr(error.message || 'Error al crear cuenta'); return; }
                localStorage.setItem('geoUser', usuario);
                localStorage.setItem('geoUserData', JSON.stringify({ nombre, edad }));
                localStorage.setItem('psNewUser', 'true');
            }
            authSystem.closeWelcomePanel();
            authSystem.showApp();
        } catch (err) {
            console.error('Error:', err);
            showErr('No se pudo conectar. Verifica tu conexión.');
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = mode === 'signup'
                    ? '<i class="fas fa-user-plus me-1"></i> CREAR CUENTA'
                    : '<i class="fas fa-sign-in-alt me-1"></i> ENTRAR';
            }
        }
    },

    logout: () => {
        localStorage.removeItem('geoUser');
        localStorage.removeItem('geoUserData');
        location.reload();
    },

    showApp: () => {
        document.getElementById('login-screen').classList.add('d-none');
        document.getElementById('app-container').classList.remove('d-none');

        const userData = JSON.parse(localStorage.getItem('geoUserData') || '{}');
        const headerName = document.getElementById('header-username');
        if (headerName) headerName.textContent = userData.nombre || localStorage.getItem('geoUser') || 'Usuario';

        geoEngine.init();
        tabSystem.init();
        panelSystem.init();
        smartSearchEngine.init();

        if (localStorage.getItem('psNewUser') === 'true') {
            setTimeout(() => onboarding.start(), 800);
            localStorage.removeItem('psNewUser');
        }
    }
};

// ==========================================
// 4. PANEL LATERAL (Side Panel)
// ==========================================
const panelSystem = {
    currentPanel: 'control',
    isOpen: false,

    init: () => { panelSystem.switchPanel('control'); },

    toggleSidePanel: () => {
        panelSystem.isOpen ? panelSystem.closeSidePanel() : panelSystem.openSidePanel();
    },

    openSidePanel: () => {
        const panel = document.getElementById('side-panel');
        const overlay = document.getElementById('side-panel-overlay');
        const tab = document.getElementById('side-panel-tab');
        if (panel) panel.classList.add('open');
        if (overlay) overlay.classList.remove('d-none');
        if (tab) tab.classList.add('hidden');
        panelSystem.isOpen = true;
    },

    closeSidePanel: () => {
        const panel = document.getElementById('side-panel');
        const overlay = document.getElementById('side-panel-overlay');
        const tab = document.getElementById('side-panel-tab');
        if (panel) panel.classList.remove('open');
        if (overlay) overlay.classList.add('d-none');
        if (tab) tab.classList.remove('hidden');
        panelSystem.isOpen = false;
    },

    switchPanel: (panelId) => {
        panelSystem.currentPanel = panelId;
        document.querySelectorAll('.sp-nav-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.panel === panelId);
        });
        document.querySelectorAll('.sp-section').forEach(sec => sec.classList.remove('active'));
        const target = document.getElementById('panel-' + panelId);
        if (target) target.classList.add('active');
    }
};

// ==========================================
// 4b. RED NEURONAL MLP
// ==========================================
const neuralEngine = {
    trainingData: [
        { i: [0.1, 0.8, 0.6, 0.9, 0.7, 0.0], o: 0.92 }, { i: [0.9, 0.2, 0.1, 0.3, 0.3, 0.0], o: 0.15 },
        { i: [0.3, 0.7, 0.5, 0.8, 0.6, 0.1], o: 0.82 }, { i: [0.0, 0.1, 0.0, 0.1, 0.2, 0.1], o: 0.30 },
        { i: [0.5, 0.9, 0.7, 0.95, 0.8, 0.2], o: 0.78 }, { i: [0.95, 0.3, 0.2, 0.5, 0.4, 0.2], o: 0.12 },
        { i: [0.2, 0.5, 0.8, 0.7, 0.6, 0.3], o: 0.85 }, { i: [0.4, 0.6, 0.6, 0.8, 0.5, 0.3], o: 0.72 },
        { i: [0.15, 0.85, 0.4, 0.7, 0.9, 0.4], o: 0.90 }, { i: [0.7, 0.4, 0.3, 0.6, 0.5, 0.4], o: 0.35 },
        { i: [0.05, 0.3, 0.2, 0.4, 0.3, 0.5], o: 0.55 }, { i: [0.6, 0.7, 0.5, 0.85, 0.7, 0.5], o: 0.58 },
        { i: [0.25, 0.9, 0.8, 0.9, 0.8, 0.6], o: 0.93 }, { i: [0.8, 0.1, 0.1, 0.2, 0.2, 0.6], o: 0.08 },
        { i: [0.35, 0.6, 0.7, 0.75, 0.6, 0.7], o: 0.75 }, { i: [0.45, 0.5, 0.4, 0.6, 0.5, 0.7], o: 0.60 },
        { i: [0.1, 0.4, 0.3, 0.5, 0.4, 0.8], o: 0.68 }, { i: [0.55, 0.8, 0.6, 0.9, 0.7, 0.8], o: 0.65 },
        { i: [0.0, 0.6, 0.5, 0.7, 0.5, 0.9], o: 0.80 }, { i: [0.75, 0.5, 0.4, 0.7, 0.6, 0.9], o: 0.30 },
        { i: [0.2, 0.7, 0.6, 0.8, 0.9, 1.0], o: 0.88 }, { i: [0.3, 0.3, 0.2, 0.3, 0.3, 0.0], o: 0.45 },
        { i: [0.5, 0.5, 0.5, 0.5, 0.5, 0.1], o: 0.55 }, { i: [0.1, 0.95, 0.9, 0.95, 0.9, 0.2], o: 0.97 },
        { i: [0.85, 0.6, 0.5, 0.8, 0.5, 0.3], o: 0.25 }, { i: [0.4, 0.75, 0.65, 0.85, 0.7, 0.4], o: 0.74 },
        { i: [0.65, 0.35, 0.25, 0.45, 0.4, 0.5], o: 0.28 }, { i: [0.15, 0.55, 0.45, 0.65, 0.6, 0.6], o: 0.76 },
        { i: [0.5, 0.4, 0.3, 0.5, 0.4, 0.7], o: 0.42 }, { i: [0.05, 0.7, 0.6, 0.8, 0.7, 0.8], o: 0.88 },
        { i: [0.3, 0.2, 0.15, 0.25, 0.3, 0.9], o: 0.40 },
    ],
    weights: null, retrainEveryTime: true,

    initWeights: () => {
        const rand = (fi, fo) => {
            const std = Math.sqrt(2.0 / fi);
            return Array.from({ length: fo }, () => Array.from({ length: fi }, () => (Math.random() * 2 - 1) * std));
        };
        neuralEngine.weights = { w1: rand(6, 10), b1: new Array(10).fill(0), w2: rand(10, 8), b2: new Array(8).fill(0), w3: rand(8, 1), b3: [0] };
    },

    relu: (x) => Math.max(0, x),
    sigmoid: (x) => 1 / (1 + Math.exp(-Math.max(-500, Math.min(500, x)))),
    reluDeriv: (x) => x > 0 ? 1 : 0,
    sigmoidDeriv: (x) => x * (1 - x),

    forward: (input) => {
        const w = neuralEngine.weights;
        const h1 = w.w1.map((n, j) => neuralEngine.relu(n.reduce((s, wt, i) => s + wt * input[i], 0) + w.b1[j]));
        const h2 = w.w2.map((n, j) => neuralEngine.relu(n.reduce((s, wt, i) => s + wt * h1[i], 0) + w.b2[j]));
        const output = neuralEngine.sigmoid(w.w3[0].reduce((s, wt, i) => s + wt * h2[i], 0) + w.b3[0]);
        return { h1, h2, output };
    },

    train: (epochs = 2000, lr = 0.05) => {
        neuralEngine.initWeights();
        const w = neuralEngine.weights;
        for (let epoch = 0; epoch < epochs; epoch++) {
            for (const sample of neuralEngine.trainingData) {
                const { h1, h2, output } = neuralEngine.forward(sample.i);
                const error = sample.o - output;
                const dOut = error * neuralEngine.sigmoidDeriv(output);
                const dW3 = h2.map(h => dOut * h);
                const dH2 = w.w3[0].map((wt, i) => wt * dOut * neuralEngine.reluDeriv(h2[i]));
                const dH1 = Array.from({ length: 10 }, (_, i) => {
                    let sum = 0; for (let j = 0; j < w.w2.length; j++) sum += w.w2[j][i] * dH2[j];
                    return sum * neuralEngine.reluDeriv(h1[i]);
                });
                w.w3[0] = w.w3[0].map((wt, i) => wt + lr * dW3[i]); w.b3[0] += lr * dOut;
                for (let j = 0; j < w.w2.length; j++) { for (let i = 0; i < w.w2[j].length; i++) w.w2[j][i] += lr * dH2[j] * h1[i]; w.b2[j] += lr * dH2[j]; }
                for (let j = 0; j < w.w1.length; j++) { for (let i = 0; i < w.w1[j].length; i++) w.w1[j][i] += lr * dH1[j] * sample.i[i]; w.b1[j] += lr * dH1[j]; }
            }
            if (epoch % 500 === 0) lr *= 0.9;
        }
    },

    predict: (comp, esc, ofi, traf, zona, tipoNegocio) => {
        neuralEngine.train(2500, 0.05);
        const tipoNorm = tipoNegocio !== undefined ? tipoNegocio / 25 : 0.6;
        const { output } = neuralEngine.forward([Math.min(1, comp / 20), Math.min(1, esc / 15), Math.min(1, ofi / 10), Math.min(1, traf / 25), zona, tipoNorm]);
        return Math.round(output * 100);
    }
};

// ==========================================
// 4c. BUSCAR MEJOR OPORTUNIDAD DE NEGOCIO
// ==========================================
const smartSearchEngine = {
    markers: [], searching: false, bestResult: null,

    init: () => {
        const sel = document.getElementById('smart-businessType');
        if (!sel) return;
        sel.innerHTML = '';
        for (const [key, val] of Object.entries(BUSINESS_TYPES)) {
            const opt = document.createElement('option');
            opt.value = key; opt.innerText = val.label;
            sel.appendChild(opt);
        }
    },

    setStatus: (msg, show = true) => {
        const el = document.getElementById('smart-status');
        if (!el) return;
        el.textContent = msg; el.classList.toggle('d-none', !show);
    },

    generateGrid: (cLat, cLon, radiusM, gs = 4) => {
        const pts = [];
        const latD = radiusM / 111320, lonD = radiusM / (111320 * Math.cos(cLat * Math.PI / 180));
        for (let i = 0; i < gs; i++) for (let j = 0; j < gs; j++) {
            const pLat = cLat - latD + (2 * latD * i / (gs - 1));
            const pLon = cLon - lonD + (2 * lonD * j / (gs - 1));
            // Solo incluir puntos que caigan dentro del radio circular
            if (haversineMeters(cLat, cLon, pLat, pLon) <= radiusM) {
                pts.push({ lat: pLat, lon: pLon });
            }
        }
        // Siempre incluir el punto central
        pts.push({ lat: cLat, lon: cLon });
        return pts;
    },

    queryPoint: async (lat, lon, osmTag, sr) => {
        const q = `[out:json][timeout:15];(node[${osmTag}](around:${sr},${lat},${lon});node["amenity"="university"](around:${sr},${lat},${lon});node["amenity"="school"](around:${sr},${lat},${lon});node["office"](around:${sr},${lat},${lon});node["highway"="bus_stop"](around:${sr},${lat},${lon}););out body;`;
        try {
            const data = await (await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(q)}`)).json();
            let s = { competencia: 0, escuelas: 0, oficinas: 0, trafico: 0 };
            (data.elements || []).forEach(n => {
                const t = n.tags || {};
                if (osmTag.includes(t.amenity) || osmTag.includes(t.shop) || osmTag.includes(t.leisure) || osmTag.includes(t.tourism)) s.competencia++;
                else if (t.amenity === 'university' || t.amenity === 'school') s.escuelas++;
                else if (t.office) s.oficinas++;
                else if (t.highway === 'bus_stop') s.trafico++;
            });
            return s;
        } catch (e) { return { competencia: 0, escuelas: 0, oficinas: 0, trafico: 0 }; }
    },

    generateAISummary: (best, all, label) => {
        const avg = (k) => all.reduce((s, r) => s + r.stats[k], 0) / all.length;
        const avgC = avg('competencia'), total = all.length;
        let s = '';
        s += `<p><strong>Analisis de ${total} zonas para ${label}.</strong> Red neuronal evaluo competencia, educacion, oficinas y transito. Viabilidad: <strong>${best.score}%</strong>.</p>`;

        if (best.stats.competencia === 0) {
            s += `<p><strong>Zona Libre:</strong> Sin competencia directa detectada.</p>`;
        } else if (best.stats.competencia < avgC) {
            const pct = avgC > 0 ? Math.round((1 - best.stats.competencia / avgC) * 100) : 100;
            s += `<p><strong>Baja competencia:</strong> ${best.stats.competencia} competidores (${pct}% menos que promedio).</p>`;
        } else {
            s += `<p><strong>Competencia:</strong> ${best.stats.competencia} competidores, compensado por atractores.</p>`;
        }

        const t = best.stats.escuelas + best.stats.oficinas + best.stats.trafico;
        if (t > 0) {
            const f = [];
            if (best.stats.escuelas > 0) f.push(`${best.stats.escuelas} centro(s) educativo(s)`);
            if (best.stats.oficinas > 0) f.push(`${best.stats.oficinas} oficina(s)`);
            if (best.stats.trafico > 0) f.push(`${best.stats.trafico} parada(s) transporte`);
            s += `<p><strong>Atractores:</strong> ${f.join(', ')}.</p>`;
        }

        if (best.score >= 75) s += `<p><strong>Zona altamente viable</strong> para ${label.toLowerCase()}.</p>`;
        else if (best.score >= 50) s += `<p><strong>Viabilidad moderada.</strong> Confirmar con estudio de campo.</p>`;
        else s += `<p><strong>Precaucion.</strong> Ampliar radio o considerar otro rubro.</p>`;

        s += `<p><em>${best.distancia}m del centro - (${best.lat.toFixed(4)}, ${best.lon.toFixed(4)})</em></p>`;
        return s;
    },

    buscar: async () => {
        if (smartSearchEngine.searching) return;
        smartSearchEngine.searching = true;
        smartSearchEngine.clearMarkers();

        const btn = document.getElementById('smart-search-btn');
        if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i> Analizando'; }

        const typeKey = document.getElementById('smart-businessType')?.value || 'cafeteria';
        const radius = parseInt(document.getElementById('presupuesto-radio')?.value) || 1000;
        const biz = BUSINESS_TYPES[typeKey];

        if (!biz) { smartSearchEngine.setStatus('Tipo no válido'); smartSearchEngine.searching = false; if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-magic me-1"></i> BUSCAR MEJOR OPORTUNIDAD'; } return; }

        smartSearchEngine.setStatus('Entrenando IA con tipo de negocio...');
        await new Promise(r => setTimeout(r, 50));

        const centerCoords = userLocation || geoEngine.getCenterCoords();
        const cLat = centerCoords[0], cLon = centerCoords[1];
        const gs = radius <= 1000 ? 3 : radius <= 3000 ? 4 : 5;
        const pts = smartSearchEngine.generateGrid(cLat, cLon, radius, gs);
        const sr = Math.max(300, Math.round(radius / gs));

        smartSearchEngine.setStatus(`Escaneando ${pts.length} zonas...`);

        if (geoEngine.map) {
            geoEngine.map.setView([cLat, cLon], radius <= 1000 ? 15 : radius <= 2000 ? 14 : 13);
            const c = L.circle([cLat, cLon], { color: '#7c3aed', fillColor: '#7c3aed', fillOpacity: 0.05, radius, dashArray: '8 4' }).addTo(geoEngine.map);
            smartSearchEngine.markers.push(c);
        }

        const results = [];
        const tipoNegocio = biz.tipo || 0;

        for (let i = 0; i < pts.length; i++) {
            smartSearchEngine.setStatus(`Zona ${i + 1}/${pts.length}...`);
            const stats = await smartSearchEngine.queryPoint(pts[i].lat, pts[i].lon, biz.osm, sr);
            const score = neuralEngine.predict(stats.competencia, stats.escuelas, stats.oficinas, stats.trafico, 0.6, tipoNegocio);
            results.push({ lat: pts[i].lat, lon: pts[i].lon, score, stats, distancia: haversineMeters(cLat, cLon, pts[i].lat, pts[i].lon) });
            if (i < pts.length - 1) await new Promise(r => setTimeout(r, 800));
        }

        results.sort((a, b) => b.score - a.score);
        const best = results[0];

        if (best && geoEngine.map) {
            smartSearchEngine.bestResult = best;
            const icon = L.divIcon({
                className: 'best-marker',
                html: `<div style="background:linear-gradient(135deg,#7c3aed,#a78bfa);border:3px solid #fff;border-radius:50%;width:36px;height:36px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 16px rgba(124,58,237,0.6);animation:pulse-m 2s infinite"><i class="fas fa-star" style="color:#fff;font-size:16px"></i></div><style>@keyframes pulse-m{0%,100%{transform:scale(1)}50%{transform:scale(1.15)}}</style>`,
                iconSize: [36, 36], iconAnchor: [18, 18], popupAnchor: [0, -22]
            });
            const m = L.marker([best.lat, best.lon], { icon }).addTo(geoEngine.map);
            m.bindPopup(`<div style="text-align:center;min-width:150px"><strong style="color:#7c3aed"><i class="fas fa-star"></i> Mejor Ubicación</strong><br><span style="font-size:1.3em;font-weight:bold;color:#2ecc71">${best.score}%</span><br><small>Comp:${best.stats.competencia} Esc:${best.stats.escuelas} Ofi:${best.stats.oficinas} Traf:${best.stats.trafico}<br>${best.distancia}m</small></div>`).openPopup();
            smartSearchEngine.markers.push(m);
            geoEngine.map.setView([best.lat, best.lon], 15);

            lastAISummary = smartSearchEngine.generateAISummary(best, results, biz.label);

            const card = document.getElementById('best-point-summary');
            const se = document.getElementById('best-point-score');
            const de = document.getElementById('best-point-details');
            if (card && se && de) {
                se.textContent = `${best.score}% viable`;
                de.innerHTML = `Comp:${best.stats.competencia} Esc:${best.stats.escuelas} Ofi:${best.stats.oficinas} Traf:${best.stats.trafico}<br><small>Ver resumen en <strong>Análisis</strong></small>`;
                card.classList.remove('d-none');
            }

            const aiS = document.getElementById('ai-summary-section');
            const aiT = document.getElementById('ai-summary-text');
            if (aiS && aiT) { aiT.innerHTML = lastAISummary; aiS.classList.remove('d-none'); }
        }

        smartSearchEngine.setStatus(`Mejor: ${best?.score || 0}%`);
        smartSearchEngine.searching = false;
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-magic me-1"></i> BUSCAR MEJOR OPORTUNIDAD'; }
    },

    clearMarkers: () => {
        if (geoEngine.map) smartSearchEngine.markers.forEach(m => geoEngine.map.removeLayer(m));
        smartSearchEngine.markers = [];
        smartSearchEngine.bestResult = null;
        const c = document.getElementById('best-point-summary');
        if (c) c.classList.add('d-none');
        smartSearchEngine.setStatus('', false);
    }
};

// ==========================================
// 5. PESTAÑAS
// ==========================================
const tabSystem = {
    currentTab: 'mapa',
    init: () => {
        document.querySelectorAll('.tab-btn').forEach(b => { b.classList.remove('active'); if (b.dataset.tab === 'mapa') b.classList.add('active'); });
        document.getElementById('analytics-sheet').classList.remove('visible');
    },
    switchTab: (tab) => {
        tabSystem.currentTab = tab;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
        const sheet = document.getElementById('analytics-sheet');
        if (tab === 'analytics') { sheet.classList.add('visible'); chartsEngine.updateCharts(); }
        else sheet.classList.remove('visible');
    }
};

// ==========================================
// 6. GRÁFICAS (compact)
// ==========================================
const chartsEngine = {
    charts: {},
    updateCharts: () => { const s = lastStats; chartsEngine.renderTrafico(s); chartsEngine.renderEscolar(s); chartsEngine.updateCompetenciaTable(); },

    updateCompetenciaTable: () => {
        const tb = document.getElementById('competencia-tbody');
        if (!tb) return;
        if (lastCompetenciaList.length === 0) { tb.innerHTML = '<tr><td colspan="4" class="competencia-empty">Ejecuta una búsqueda</td></tr>'; return; }
        tb.innerHTML = lastCompetenciaList.map((c, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(c.nombre)}</td><td><span class="dist-badge">${c.distancia < 1000 ? c.distancia + ' m' : (c.distancia / 1000).toFixed(1) + ' km'}</span></td><td>${escapeHtml(c.calle)}</td></tr>`).join('');
    },

    destroyChart: (id) => { if (chartsEngine.charts[id]) { chartsEngine.charts[id].destroy(); chartsEngine.charts[id] = null; } },

    renderTrafico: (s) => {
        chartsEngine.destroyChart('trafico');
        const ctx = document.getElementById('chart-trafico');
        if (!ctx) return;
        chartsEngine.charts.trafico = new Chart(ctx, {
            type: 'bar',
            data: { labels: ['Bus', 'Oficinas', 'Escuelas'], datasets: [{ data: [s.trafico, s.oficinas, s.estudiantes], backgroundColor: ['#f1c40f', '#3498db', '#2ecc71'], borderRadius: 6 }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { ticks: { color: '#999', font: { size: 9 } }, grid: { color: 'rgba(255,255,255,0.05)' } }, x: { ticks: { color: '#999', font: { size: 9 } }, grid: { display: false } } } }
        });
    },

    renderEscolar: (s) => {
        chartsEngine.destroyChart('escolar');
        const ctx = document.getElementById('chart-escolar');
        if (!ctx) return;
        chartsEngine.charts.escolar = new Chart(ctx, {
            type: 'radar',
            data: { labels: ['Escuelas', 'Trafico', 'Oficinas', 'Sin comp.'], datasets: [{ data: [s.estudiantes * 10 || 5, s.trafico * 5 || 5, s.oficinas * 5 || 5, Math.max(5, 100 - s.competencia * 8)], backgroundColor: 'rgba(46,204,113,0.2)', borderColor: '#2ecc71', pointBackgroundColor: '#2ecc71' }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { r: { min: 0, max: 100, ticks: { color: '#999', backdropColor: 'transparent', font: { size: 8 } }, grid: { color: 'rgba(255,255,255,0.1)' }, pointLabels: { color: '#bbb', font: { size: 9 } } } } }
        });
    }
};

// ==========================================
// 7. MOTOR GEOESPACIAL
// ==========================================
const geoEngine = {
    map: null, layers: [],

    getCenterCoords: () => {
        if (userLocation) return userLocation;
        if (geoEngine.map) {
            const center = geoEngine.map.getCenter();
            return [center.lat, center.lng];
        }
        return COORDS_PUEBLA;
    },

    requestUserLocation: () => {
        return new Promise((resolve) => {
            if (!navigator.geolocation) {
                console.warn("Geolocalización no soportada");
                resolve(null);
                return;
            }
            
            const options = {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 300000
            };
            
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    userLocation = [position.coords.latitude, position.coords.longitude];
                    console.log("Ubicación obtenida:", userLocation);
                    resolve(userLocation);
                },
                (error) => {
                    console.warn("Error de geolocalización:", error.message);
                    switch(error.code) {
                        case error.PERMISSION_DENIED:
                            console.log("Permiso de ubicación denegado");
                            break;
                        case error.POSITION_UNAVAILABLE:
                            console.log("Ubicación no disponible");
                            break;
                        case error.TIMEOUT:
                            console.log("Tiempo de espera agotado");
                            break;
                    }
                    resolve(null);
                },
                options
            );
        });
    },

    init: async () => {
        const sel = document.getElementById('businessType');
        if (!sel) return;
        sel.innerHTML = '';
        for (const [key, val] of Object.entries(BUSINESS_TYPES)) {
            const opt = document.createElement('option');
            opt.value = key; opt.innerText = val.label; sel.appendChild(opt);
        }

        await geoEngine.requestUserLocation();
        const centerCoords = userLocation || COORDS_PUEBLA;

        geoEngine.map = L.map('map').setView(centerCoords, 14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OSM' }).addTo(geoEngine.map);

        if (userLocation) {
            const userIcon = L.divIcon({
                className: 'user-marker',
                html: `<div style="background:#3b82f6;border:3px solid #fff;border-radius:50%;width:20px;height:20px;box-shadow:0 2px 8px rgba(59,130,246,0.6)"></div>`,
                iconSize: [20, 20], iconAnchor: [10, 10]
            });
            L.marker(centerCoords, { icon: userIcon }).addTo(geoEngine.map).bindPopup("Tu ubicación").openPopup();
        } else {
            L.marker(COORDS_PUEBLA).addTo(geoEngine.map).bindPopup("Ubicación Objetivo").openPopup();
        }
    },

    ejecutarAnalisis: async () => {
        const typeKey = document.getElementById('businessType').value;
        const radius = document.getElementById('radius').value;
        const biz = BUSINESS_TYPES[typeKey];
        const centerCoords = userLocation || geoEngine.getCenterCoords();
        geoEngine.layers.forEach(l => geoEngine.map.removeLayer(l));
        geoEngine.layers = [];

        const circle = L.circle(centerCoords, { color: '#7c3aed', fillColor: '#7c3aed', fillOpacity: 0.1, radius: parseInt(radius) }).addTo(geoEngine.map);
        geoEngine.layers.push(circle);
        geoEngine.map.fitBounds(circle.getBounds());

        const q = `[out:json][timeout:25];(node[${biz.osm}](around:${radius},${centerCoords[0]},${centerCoords[1]});node["amenity"="university"](around:${radius},${centerCoords[0]},${centerCoords[1]});node["amenity"="school"](around:${radius},${centerCoords[0]},${centerCoords[1]});node["office"](around:${radius},${centerCoords[0]},${centerCoords[1]});node["highway"="bus_stop"](around:${radius},${centerCoords[0]},${centerCoords[1]}););out body;`;
        try {
            const data = await (await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(q)}`)).json();
            geoEngine.procesarResultados(data.elements, biz.osm, centerCoords);
        } catch (e) { console.error(e); alert("Error de conexión con OSM."); }
    },

    procesarResultados: (nodos, osmTag, centerCoords) => {
        let stats = { competencia: 0, estudiantes: 0, oficinas: 0, trafico: 0 };
        const compList = [];
        nodos.forEach(nodo => {
            let color = "#333";
            const t = nodo.tags || {};
            if (osmTag.includes(t.amenity) || osmTag.includes(t.shop)) {
                stats.competencia++;
                compList.push({ nombre: t.name || t.amenity || t.shop || 'Competencia', calle: t['addr:street'] || t['addr:road'] || '—', distancia: haversineMeters(centerCoords[0], centerCoords[1], nodo.lat, nodo.lon) });
                const ci = L.divIcon({ className: 'comp-marker', html: `<div style="background:#dc3545;border:2px solid #fff;border-radius:50% 50% 50% 0;width:26px;height:26px;transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.4)"><i class="fas fa-flag" style="transform:rotate(45deg);color:#fff;font-size:10px"></i></div>`, iconSize: [26, 26], iconAnchor: [13, 26], popupAnchor: [0, -26] });
                const cm = L.marker([nodo.lat, nodo.lon], { icon: ci }).addTo(geoEngine.map);
                cm.bindPopup(`<strong style="color:#dc3545"><i class="fas fa-flag me-1"></i>${escapeHtml(t.name || 'Competencia')}</strong><br><small>${escapeHtml(t['addr:street'] || '—')}</small>`);
                geoEngine.layers.push(cm);
            } else if (t.amenity === 'university' || t.amenity === 'school') { stats.estudiantes++; color = "#28a745"; }
            else if (t.office) { stats.oficinas++; color = "#007bff"; }
            else if (t.highway === 'bus_stop') { stats.trafico++; color = "#ffc107"; }

            if (!(osmTag.includes(t.amenity) || osmTag.includes(t.shop))) {
                geoEngine.layers.push(L.circleMarker([nodo.lat, nodo.lon], { radius: 5, color: "white", weight: 1, fillColor: color, fillOpacity: 0.9 }).addTo(geoEngine.map));
            }
        });
        compList.sort((a, b) => a.distancia - b.distancia);
        lastCompetenciaList = compList;
        geoEngine.determinarContexto(stats);
    },

    determinarContexto: (stats) => {
        const ul = document.getElementById('context-list');
        if (ul) ul.innerHTML = "";
        let v = 50;
        if (stats.estudiantes > 2) { agregarContexto("Zona Universitaria", "Alta afluencia joven", "ctx-success"); v += 20; }
        if (stats.oficinas > 5) { agregarContexto("Zona Corporativa", "Demanda ejecutiva", "ctx-info"); v += 15; }
        if (stats.trafico > 10) { agregarContexto("Alto Transito", "Visibilidad maxima", "ctx-warning"); v += 10; }
        else if (stats.trafico < 2) { agregarContexto("Zona Tranquila", "Poco flujo", "ctx-warning"); v -= 10; }
        if (stats.competencia === 0) { agregarContexto("Zona Libre", "Sin competencia directa", "ctx-success"); v += 10; }
        else if (stats.competencia > 10) { agregarContexto("Saturado", "Mucha competencia", "ctx-danger"); v -= 30; }

        v = Math.max(0, Math.min(100, v));
        lastStats = { ...stats, viabilityScore: v };

        const sv = document.getElementById('score-val'); if (sv) sv.innerText = v;
        const rc = document.getElementById('res-competencia'); if (rc) rc.innerText = stats.competencia;
        const ra = document.getElementById('res-atractores'); if (ra) ra.innerText = (stats.estudiantes + stats.oficinas + stats.trafico);

        const c = document.querySelector('.score-circle');
        if (c) {
            if (v > 70) { c.style.borderColor = "#2ecc71"; c.style.color = "#27ae60"; }
            else if (v < 40) { c.style.borderColor = "#e74c3c"; c.style.color = "#c0392b"; }
            else { c.style.borderColor = "#f1c40f"; c.style.color = "#d35400"; }
        }

        panelSystem.switchPanel('diagnostico');
        panelSystem.openSidePanel();
    }
};

function agregarContexto(titulo, desc, cls) {
    const ul = document.getElementById('context-list');
    if (!ul) return;
    const li = document.createElement('li');
    li.innerHTML = `<span class="context-badge ${cls}">${titulo}</span> ${desc}`;
    ul.appendChild(li);
}

// ==========================================
// 8. ONBOARDING INTERACTIVO (primera vez)
// ==========================================
const onboarding = {
    currentStep: 0,
    steps: [
        {
            icon: '<i class="fas fa-map-marked-alt fa-2x"></i>',
            title: 'Bienvenido a PlaceStreet',
            desc: 'Tu asistente inteligente para encontrar la mejor ubicación de negocio. Te guiaremos paso a paso por las funciones principales.',
            action: null // No action, just intro
        },
        {
            icon: '<i class="fas fa-sliders-h fa-2x"></i>',
            title: 'Panel de Herramientas',
            desc: 'Aquí está tu pestaña de "Panel" en el borde derecho. Al tocarla se despliegan todas las herramientas. ¡Mira cómo se abre!',
            action: () => {
                panelSystem.openSidePanel();
                panelSystem.switchPanel('control');
            }
        },
        {
            icon: '<i class="fas fa-search-location fa-2x"></i>',
            title: 'Buscar Competencia',
            desc: 'En la sección "Control", selecciona un tipo de negocio y un radio. Presiona "Buscar Competencia" para ver quién ya está en la zona.',
            action: () => {
                panelSystem.openSidePanel();
                panelSystem.switchPanel('control');
            }
        },
        {
            icon: '<i class="fas fa-stethoscope fa-2x"></i>',
            title: 'Diagnóstico',
            desc: 'Después de buscar competencia, esta sección muestra el puntaje de viabilidad, competidores y contexto detectado de la zona.',
            action: () => {
                panelSystem.openSidePanel();
                panelSystem.switchPanel('diagnostico');
            }
        },
        {
            icon: '<i class="fas fa-bullseye fa-2x"></i>',
            title: 'Buscar Mejor Oportunidad',
            desc: 'La red neuronal analiza múltiples zonas y marca en el mapa el MEJOR punto para tu negocio con una estrella pulsante.',
            action: () => {
                panelSystem.openSidePanel();
                panelSystem.switchPanel('busqueda');
            }
        },
        {
            icon: '<i class="fas fa-chart-pie fa-2x"></i>',
            title: 'Pestaña de Análisis',
            desc: 'Toca "Análisis" en la barra inferior para ver gráficas detalladas, tabla de competencia y el resumen de IA explicando la recomendación.',
            action: () => {
                panelSystem.closeSidePanel();
                tabSystem.switchTab('analytics');
            }
        }
    ],

    start: () => {
        onboarding.currentStep = 0;
        onboarding.render();
        document.getElementById('onboarding-overlay').classList.remove('d-none');
    },

    render: () => {
        const step = onboarding.steps[onboarding.currentStep];

        // Ejecutar acción asociada al paso (abrir panel, cambiar sección, etc.)
        if (step.action) step.action();

        // Backdrop difuminado solo en el primer paso
        const backdrop = document.querySelector('.onboarding-backdrop');
        if (backdrop) {
            if (onboarding.currentStep === 0) {
                backdrop.style.background = 'rgba(0, 0, 0, 0.7)';
                backdrop.style.backdropFilter = 'blur(8px)';
                backdrop.style.webkitBackdropFilter = 'blur(8px)';
            } else {
                backdrop.style.background = 'rgba(0, 0, 0, 0.25)';
                backdrop.style.backdropFilter = 'none';
                backdrop.style.webkitBackdropFilter = 'none';
            }
        }

        document.getElementById('onboard-icon').innerHTML = step.icon;
        document.getElementById('onboard-title').textContent = step.title;
        document.getElementById('onboard-desc').textContent = step.desc;
        document.getElementById('onboard-step-num').textContent = onboarding.currentStep + 1;
        document.getElementById('onboard-step-total').textContent = onboarding.steps.length;

        const nextBtn = document.getElementById('onboard-next');
        if (onboarding.currentStep === onboarding.steps.length - 1) {
            nextBtn.innerHTML = '<i class="fas fa-rocket me-1"></i> Empezar';
        } else {
            nextBtn.innerHTML = 'Siguiente <i class="fas fa-arrow-right ms-1"></i>';
        }
    },

    next: () => {
        if (onboarding.currentStep < onboarding.steps.length - 1) {
            onboarding.currentStep++;
            onboarding.render();
        } else {
            onboarding.skip();
        }
    },

    skip: () => {
        document.getElementById('onboarding-overlay').classList.add('d-none');
        // Restaurar estado limpio
        panelSystem.closeSidePanel();
        tabSystem.switchTab('mapa');
    }
};

// ==========================================
// INIT
// ==========================================
window.onload = authSystem.init;
