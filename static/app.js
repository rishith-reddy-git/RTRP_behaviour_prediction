document.addEventListener('DOMContentLoaded', () => {
    // API endpoints (Academy Portal)
    const API_STUDENTS_LIST = '/api/v1/student/list';
    const API_STUDENT_PROFILE = '/api/v1/student/profile';
    const API_STUDENT_EMBEDDINGS = '/api/v1/student/embeddings';
    const API_STUDENT_COHORT = '/api/v1/student/cohort/compare';
    
    // API endpoints (Universal ML Sandbox)
    const API_SANDBOX_PRESET = '/api/v1/student/preset';
    const API_SANDBOX_UPLOAD = '/api/v1/student/upload';
    const API_SANDBOX_TRAIN = '/api/v1/student/train';
    const API_SANDBOX_PREDICT = '/api/v1/student/predict';

    // Chart.js Instances
    let embeddingsScatterChartInstance = null;
    let behaviorRadarChartInstance = null;
    let trajectoryLineChartInstance = null;
    let sandboxLossChartInstance = null;
    let sandboxImportanceChartInstance = null;

    // Current State Variables
    let activeStudentTwin = "101";
    let currentSandboxDataset = null;
    let sandboxSelectedFeatures = [];
    let sandboxSelectedTarget = "";
    let trainedSandboxModelType = "";

    // DOM Elements
    const studentTwinSelect = document.getElementById('student-twin-select');
    const globalStudentRow = document.getElementById('global-student-selector-row');
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');

    // -------------------------------------------------------------
    // TAB MANAGER
    // -------------------------------------------------------------
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(p => p.classList.remove('active'));

            btn.classList.add('active');
            const tabId = btn.getAttribute('data-tab');
            document.getElementById(tabId).classList.add('active');

            // Hide global student selector unless on Digital Twin tab
            if (tabId === 'tab-digital-twin') {
                globalStudentRow.classList.remove('hide');
            } else {
                globalStudentRow.classList.add('hide');
            }

            // Refresh tab-specific layouts
            if (tabId === 'tab-classroom') {
                loadClassroomDashboard();
            } else if (tabId === 'tab-digital-twin') {
                loadStudentTwinDashboard();
            }
        });
    });

    // Global selector trigger
    if (studentTwinSelect) studentTwinSelect.addEventListener('change', (e) => {
        activeStudentTwin = e.target.value;
        loadStudentTwinDashboard();
        resetCoachChat();
    });

    // -------------------------------------------------------------
    // TAB 1: UNIVERSAL BEHAVIOR ANALYTICS & EDA CONTROLLER
    // -------------------------------------------------------------
    const mainEdaDomainSelect = document.getElementById('main-eda-domain-select');
    const mainEdaDomainBadge = document.getElementById('main-eda-domain-badge');
    const mainEdaUploadGroup = document.getElementById('main-eda-upload-group');
    const mainEdaFileInput = document.getElementById('main-eda-file-input');
    const btnEdaQuickQuery = document.getElementById('btn-eda-quick-query');
    const edaQuickQueryInput = document.getElementById('eda-quick-query-input');
    const edaQuickQueryResult = document.getElementById('eda-quick-query-result');

    const DOMAIN_PRESETS = {
        saas: {
            badge: "Active Domain: SaaS Workspace Retention 💻",
            rows: "14,250",
            cols: "6 Features",
            target: "Renewal Status",
            headers: ["Workspace_ID", "Active_Seats", "Power_Features_Used", "Support_Tickets", "Days_Inactive", "Churn_Risk"],
            preview: [
                {"Workspace_ID": "WS-901", "Active_Seats": 48, "Power_Features_Used": 12, "Support_Tickets": 1, "Days_Inactive": 2, "Churn_Risk": "Low"},
                {"Workspace_ID": "WS-902", "Active_Seats": 5, "Power_Features_Used": 2, "Support_Tickets": 8, "Days_Inactive": 14, "Churn_Risk": "High"},
                {"Workspace_ID": "WS-903", "Active_Seats": 20, "Power_Features_Used": 8, "Support_Tickets": 3, "Days_Inactive": 4, "Churn_Risk": "Medium"},
                {"Workspace_ID": "WS-904", "Active_Seats": 120, "Power_Features_Used": 25, "Support_Tickets": 0, "Days_Inactive": 1, "Churn_Risk": "Low"},
                {"Workspace_ID": "WS-905", "Active_Seats": 12, "Power_Features_Used": 4, "Support_Tickets": 5, "Days_Inactive": 9, "Churn_Risk": "High"}
            ],
            segments: [
                { title: "Power Champions (45%)", type: "text-green", desc: "High seat utilization, weekly active power feature usage." },
                { title: "Core Adopters (38%)", type: "text-indigo", desc: "Steady activity loops, standard support ticket resolution." },
                { title: "At-Risk Workspaces (17%)", type: "text-red", desc: "Declining login frequency, elevated escalation tickets." }
            ]
        },
        ecommerce: {
            badge: "Active Domain: E-Commerce Shopper Trajectories 🛍",
            rows: "28,400",
            cols: "7 Features",
            target: "Checkout Conversion",
            headers: ["Session_ID", "Dwell_Time_Sec", "Pages_Viewed", "Cart_Items", "Coupon_Used", "Checkout_Completed"],
            preview: [
                {"Session_ID": "SESS-101", "Dwell_Time_Sec": 420, "Pages_Viewed": 12, "Cart_Items": 3, "Coupon_Used": "Yes", "Checkout_Completed": "Yes"},
                {"Session_ID": "SESS-102", "Dwell_Time_Sec": 45, "Pages_Viewed": 2, "Cart_Items": 0, "Coupon_Used": "No", "Checkout_Completed": "No"},
                {"Session_ID": "SESS-103", "Dwell_Time_Sec": 180, "Pages_Viewed": 6, "Cart_Items": 1, "Coupon_Used": "No", "Checkout_Completed": "No"},
                {"Session_ID": "SESS-104", "Dwell_Time_Sec": 680, "Pages_Viewed": 18, "Cart_Items": 5, "Coupon_Used": "Yes", "Checkout_Completed": "Yes"},
                {"Session_ID": "SESS-105", "Dwell_Time_Sec": 310, "Pages_Viewed": 8, "Cart_Items": 2, "Coupon_Used": "Yes", "Checkout_Completed": "Yes"}
            ],
            segments: [
                { title: "High-Intent Shoppers (52%)", type: "text-green", desc: "High product dwell time, multi-item carts, coupon conversion." },
                { title: "Window Browsers (33%)", type: "text-indigo", desc: "Moderate category exploration without active cart additions." },
                { title: "Cart Abandoners (15%)", type: "text-red", desc: "Added items to cart but exited before completing checkout." }
            ]
        },
        gaming: {
            badge: "Active Domain: Gaming Skill & Engagement Loops 🎮",
            rows: "89,400",
            cols: "6 Features",
            target: "Day-7 Retention",
            headers: ["Player_ID", "Session_Minutes", "Match_Win_Ratio", "Quests_Done", "Rage_Quits", "D7_Retained"],
            preview: [
                {"Player_ID": "PLY-001", "Session_Minutes": 120, "Match_Win_Ratio": 0.65, "Quests_Done": 8, "Rage_Quits": 0, "D7_Retained": "Yes"},
                {"Player_ID": "PLY-002", "Session_Minutes": 25, "Match_Win_Ratio": 0.20, "Quests_Done": 1, "Rage_Quits": 4, "D7_Retained": "No"},
                {"Player_ID": "PLY-003", "Session_Minutes": 60, "Match_Win_Ratio": 0.50, "Quests_Done": 4, "Rage_Quits": 1, "D7_Retained": "Yes"},
                {"Player_ID": "PLY-004", "Session_Minutes": 180, "Match_Win_Ratio": 0.82, "Quests_Done": 15, "Rage_Quits": 0, "D7_Retained": "Yes"},
                {"Player_ID": "PLY-005", "Session_Minutes": 30, "Match_Win_Ratio": 0.30, "Quests_Done": 2, "Rage_Quits": 2, "D7_Retained": "No"}
            ],
            segments: [
                { title: "Hardcore Competitors (35%)", type: "text-green", desc: "Long daily sessions, high quest ratio, active Battle Pass progress." },
                { title: "Casual Explorers (48%)", type: "text-indigo", desc: "Social party matches, moderate win rates." },
                { title: "Frustrated Players (17%)", type: "text-red", desc: "Loss streaks, high rage-quit probability." }
            ]
        },
        students: {
            badge: "Active Domain: Student Study Loops 🏫",
            rows: "10 Twins",
            cols: "6 Features",
            target: "Burnout Risk Tier",
            headers: ["Student_ID", "CGPA", "Attendance_Rate", "Forum_Posts", "Late_Submissions", "Burnout_Risk"],
            preview: [
                {"Student_ID": "101", "CGPA": 7.45, "Attendance_Rate": "92%", "Forum_Posts": 14, "Late_Submissions": 1, "Burnout_Risk": "Low"},
                {"Student_ID": "102", "CGPA": 6.20, "Attendance_Rate": "65%", "Forum_Posts": 2, "Late_Submissions": 7, "Burnout_Risk": "High"},
                {"Student_ID": "103", "CGPA": 8.20, "Attendance_Rate": "88%", "Forum_Posts": 18, "Late_Submissions": 3, "Burnout_Risk": "Medium"},
                {"Student_ID": "105", "CGPA": 9.50, "Attendance_Rate": "98%", "Forum_Posts": 32, "Late_Submissions": 0, "Burnout_Risk": "Low"},
                {"Student_ID": "106", "CGPA": 7.10, "Attendance_Rate": "74%", "Forum_Posts": 8, "Late_Submissions": 5, "Burnout_Risk": "High"}
            ],
            segments: [
                { title: "Hyper-Focused Achievers (40%)", type: "text-green", desc: "Consistently high CGPA, early submission timing." },
                { title: "Collaborative Pathfinders (40%)", type: "text-indigo", desc: "Active peer group study, steady academic trajectory." },
                { title: "Vulnerable Burnout Candidates (20%)", type: "text-red", desc: "Declining portal activity, late-night cramming loops." }
            ]
        }
    };

    async function loadClassroomDashboard() {
        try {
            const domainKey = mainEdaDomainSelect ? mainEdaDomainSelect.value : 'saas';
            updateMainEdaView(domainKey);

            // Fetch Embeddings Scatter plot
            const embRes = await fetch(API_STUDENT_EMBEDDINGS);
            if (embRes.ok) {
                const embData = await embRes.json();
                renderScatterPlot(embData);
            }
        } catch (err) {
            console.error("Classroom loading failed", err);
        }
    }

    function updateMainEdaView(domainKey) {
        if (domainKey === 'custom') {
            mainEdaUploadGroup.classList.remove('hide');
            mainEdaDomainBadge.textContent = "Active Domain: Custom Upload 📤";
            return;
        }

        mainEdaUploadGroup.classList.add('hide');
        const preset = DOMAIN_PRESETS[domainKey] || DOMAIN_PRESETS.saas;

        mainEdaDomainBadge.textContent = preset.badge;
        document.getElementById('eda-stat-rows').textContent = preset.rows;
        document.getElementById('eda-stat-cols').textContent = preset.cols;
        document.getElementById('eda-stat-target').textContent = preset.target;
        document.getElementById('eda-stat-health').textContent = "100% Clean";

        // Render preview table
        renderMainEdaPreview(preset.headers, preset.preview);

        // Render Segments
        const segGrid = document.getElementById('main-eda-segments-grid');
        if (segGrid && preset.segments) {
            segGrid.innerHTML = preset.segments.map(s => `
                <div class="segment-box">
                    <div class="segment-header ${s.type}"><i class="fa-solid fa-circle-check"></i> ${s.title}</div>
                    <p style="font-size:0.75rem; color:var(--text-secondary);">${s.desc}</p>
                </div>
            `).join('');
        }
    }

    function renderMainEdaPreview(headers, rows) {
        const thead = document.getElementById('main-eda-preview-thead');
        const tbody = document.getElementById('main-eda-preview-tbody');
        if (!thead || !tbody) return;

        thead.innerHTML = `<tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>`;
        tbody.innerHTML = rows.map(r => `
            <tr>${headers.map(h => `<td>${r[h] ?? '--'}</td>`).join('')}</tr>
        `).join('');
    }

    // Connect main EDA controls
    if (mainEdaDomainSelect) {
        if (mainEdaDomainSelect) mainEdaDomainSelect.addEventListener('change', (e) => {
            updateMainEdaView(e.target.value);
        });
    }

    if (mainEdaFileInput) {
        if (mainEdaFileInput) mainEdaFileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = async (evt) => {
                try {
                    const content = evt.target.result;
                    let parsed = [];
                    if (file.name.endsWith('.json')) {
                        parsed = JSON.parse(content);
                    } else {
                        const lines = content.split('\n').map(l => l.trim()).filter(Boolean);
                        const headers = lines[0].split(',').map(h => h.trim());
                        parsed = lines.slice(1).map(l => {
                            const vals = l.split(',').map(v => v.trim());
                            const obj = {};
                            headers.forEach((h, i) => {
                                const val = vals[i];
                                obj[h] = isNaN(val) || val === "" ? val : parseFloat(val);
                            });
                            return obj;
                        });
                    }

                    const headers = Object.keys(parsed[0]);
                    document.getElementById('eda-stat-rows').textContent = parsed.length;
                    document.getElementById('eda-stat-cols').textContent = headers.length + " Features";
                    document.getElementById('eda-stat-target').textContent = headers[headers.length - 1];
                    document.getElementById('eda-stat-health').textContent = "Uploaded File Validated";

                    renderMainEdaPreview(headers, parsed.slice(0, 5));
                    mainEdaDomainBadge.textContent = `Active Domain: ${file.name} 📤`;

                } catch (err) {
                    alert("Invalid CSV or JSON file uploaded.");
                }
            };
            reader.readAsText(file);
        });
    }

    // Connect inline Quick Query buttons
    document.querySelectorAll('.card-main-eda-query .chip-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const q = btn.getAttribute('data-query');
            if (q && edaQuickQueryInput) {
                edaQuickQueryInput.value = q;
                runQuickEdaQuery(q);
            }
        });
    });

    if (btnEdaQuickQuery && edaQuickQueryInput) {
        if (btnEdaQuickQuery) btnEdaQuickQuery.addEventListener('click', () => {
            const q = edaQuickQueryInput.value.trim();
            if (q) runQuickEdaQuery(q);
        });

        if (edaQuickQueryInput) edaQuickQueryInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const q = edaQuickQueryInput.value.trim();
                if (q) runQuickEdaQuery(q);
            }
        });
    }

    async function runQuickEdaQuery(queryText) {
        if (!edaQuickQueryResult) return;
        edaQuickQueryResult.classList.remove('hide');
        edaQuickQueryResult.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-purple"></i> Analyzing query & cross-referencing dataset features...';

        const domainVal = mainEdaDomainSelect ? mainEdaDomainSelect.value : 'saas';

        try {
            const res = await fetch('/api/v1/student/query', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    query: queryText,
                    dataset_domain: domainVal
                })
            });
            if (!res.ok) throw new Error();
            const data = await res.json();

            let formatted = data.answer
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\n\n/g, '<br><br>')
                .replace(/\n/g, '<br>');

            edaQuickQueryResult.innerHTML = `
                <div style="font-weight:700; color:var(--purple-neon); margin-bottom:0.35rem;">
                    <i class="fa-solid fa-brain"></i> AI Behavior Engine Response:
                </div>
                <div>${formatted}</div>
            `;
        } catch (err) {
            edaQuickQueryResult.innerHTML = '⚠️ Query evaluation failed. Please check backend connection.';
        }
    }

    function renderScatterPlot(data) {
        const datasets = data.clusters.map(c => {
            return {
                label: c.name,
                data: data.points.filter(p => p.cluster === c.id).map(p => {
                    return { x: p.x, y: p.y, sid: p.user_id, name: p.name, cgpa: p.cgpa, risk: p.burnout_risk };
                }),
                backgroundColor: c.color,
                borderColor: 'rgba(15,23,42,0.1)',
                borderWidth: 1,
                pointRadius: 6,
                pointHoverRadius: 8
            };
        });

        if (embeddingsScatterChartInstance) {
            embeddingsScatterChartInstance.destroy();
        }

        const ctx = document.getElementById('embeddingsScatterChart').getContext('2d');
        embeddingsScatterChartInstance = new Chart(ctx, {
            type: 'scatter',
            data: { datasets: datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: '#475569', font: { family: 'Plus Jakarta Sans', size: 9 } } },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const pt = context.raw;
                                return `${pt.name} (#${pt.sid}) | CGPA: ${pt.cgpa} | Risk: ${pt.risk}`;
                            }
                        }
                    }
                },
                scales: {
                    x: { grid: { color: 'rgba(15,23,42,0.04)' }, ticks: { color: '#64748b', font: { size: 8 } }, title: { display: true, text: 'Academic Engagement Dimension', color: '#64748b' } },
                    y: { grid: { color: 'rgba(15,23,42,0.04)' }, ticks: { color: '#64748b', font: { size: 8 } }, title: { display: true, text: 'Cognitive Stress Burnout', color: '#64748b' } }
                },
                onClick: (event, elements) => {
                    if (elements.length > 0) {
                        const datasetIndex = elements[0].datasetIndex;
                        const index = elements[0].index;
                        const pt = embeddingsScatterChartInstance.data.datasets[datasetIndex].data[index];
                        
                        activeStudentTwin = pt.sid;
                        studentTwinSelect.value = pt.sid;
                        document.querySelector('.tab-btn[data-tab="tab-digital-twin"]').click();
                    }
                }
            }
        });
    }

    function populateCohortTable(rows) {
        const tbody = document.getElementById('cohort-tbody');
        tbody.innerHTML = rows.map(r => {
            const riskClass = r.burnout_risk_avg === 'High' ? 'text-red' : (r.burnout_risk_avg === 'Medium' ? 'text-orange' : 'text-green');
            return `
                <tr>
                    <td><strong>${r.group}</strong></td>
                    <td>${r.avg_cgpa}</td>
                    <td><span class="${riskClass}" style="font-weight: 700;">${r.burnout_risk_avg}</span></td>
                    <td>${r.participation}%</td>
                </tr>
            `;
        }).join('');
    }

    // Load Classroom on startup
    loadClassroomDashboard();

    // -------------------------------------------------------------
    // TAB 2: DIGITAL TWIN & SIMULATOR
    // -------------------------------------------------------------
    async function loadStudentTwinDashboard() {
        try {
            const res = await fetch(`${API_STUDENT_PROFILE}/${activeStudentTwin}`);
            if (!res.ok) throw new Error();
            const profile = await res.json();

            // Populate text profiles
            document.getElementById('profile-name').textContent = profile.name;
            document.getElementById('profile-id').textContent = `ID: ${profile.user_id} | style: ${profile.learning_style}`;
            document.getElementById('val-focus').textContent = profile.attention_trend;
            document.getElementById('val-motivation').textContent = profile.motivation + '%';
            document.getElementById('val-cgpa').textContent = profile.cgpa;

            // Render personality bars
            const barsContainer = document.getElementById('profile-personality-bars');
            barsContainer.innerHTML = Object.entries(profile.personality_traits).map(([trait, val]) => {
                return `
                    <div class="trait-bar-item">
                        <div class="trait-meta">
                            <span>${trait}</span>
                            <strong>${val}%</strong>
                        </div>
                        <div class="trait-track">
                            <div class="trait-fill" style="width: ${val}%;"></div>
                        </div>
                    </div>
                `;
            }).join('');

            // Render Gamification XP / Badges
            document.getElementById('profile-game-level').textContent = profile.gamification.level;
            document.getElementById('profile-game-streak').textContent = profile.gamification.learning_streak + 'd';
            document.getElementById('profile-game-xp').textContent = profile.gamification.xp_points;

            const badgeFlex = document.getElementById('profile-game-badges');
            badgeFlex.innerHTML = profile.gamification.badges.map(b => `<span class="badge-item"><i class="fa-solid fa-medal"></i> ${b}</span>`).join('');

            // Render spider and trajectory line charts
            renderRadarFootprint(profile.personality_traits);
            renderTrajectoryForecast(profile.trajectory_history);

            // Reset sliders to 0
            document.getElementById('sim-slider-attendance').value = 0;
            document.getElementById('sim-slider-assignment').value = 0;
            document.getElementById('sim-slider-engagement').value = 0;
            updateSliderValuesUI();

            // Fetch default intervention
            const activeAction = document.getElementById('intervention-select').value;
            fetchInterventionRecommendations(activeAction);

            // Fetch GenAI insights
            fetchGenAIInsights();

        } catch (err) {
            console.error("Twin loading failed", err);
        }
    }

    function renderRadarFootprint(traits) {
        const labels = Object.keys(traits);
        const data = Object.values(traits);

        if (behaviorRadarChartInstance) {
            behaviorRadarChartInstance.destroy();
        }

        const ctx = document.getElementById('behaviorRadarChart').getContext('2d');
        behaviorRadarChartInstance = new Chart(ctx, {
            type: 'radar',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: 'rgba(99, 102, 241, 0.15)',
                    borderColor: 'rgba(99, 102, 241, 0.85)',
                    borderWidth: 1.5,
                    pointBackgroundColor: '#6366f1'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    r: {
                        grid: { color: 'rgba(15, 23, 42, 0.05)' },
                        angleLines: { color: 'rgba(15, 23, 42, 0.05)' },
                        pointLabels: { color: '#475569', font: { family: 'Plus Jakarta Sans', size: 9 } },
                        ticks: { display: false },
                        min: 0,
                        max: 100
                    }
                }
            }
        });
    }

    function renderTrajectoryForecast(history) {
        const labels = history.map(h => `Day ${h.day}`);
        const focus = history.map(h => h.focus);
        const stress = history.map(h => h.stress);
        const consistency = history.map(h => h.consistency);

        if (trajectoryLineChartInstance) {
            trajectoryLineChartInstance.destroy();
        }

        const ctx = document.getElementById('trajectoryLineChart').getContext('2d');
        trajectoryLineChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    { label: 'Attention Focus', data: focus, borderColor: '#6366f1', fill: false, borderWidth: 1.5, pointRadius: 0 },
                    { label: 'Stress Levels', data: stress, borderColor: '#ef4444', fill: false, borderWidth: 1.5, pointRadius: 0 },
                    { label: 'Study Consistency', data: consistency, borderColor: '#10b981', fill: false, borderWidth: 1.5, pointRadius: 0 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: '#475569', font: { family: 'Plus Jakarta Sans', size: 8 } } }
                },
                scales: {
                    x: { grid: { display: false }, ticks: { color: '#64748b', font: { size: 8 } } },
                    y: { grid: { color: 'rgba(15,23,42,0.04)' }, ticks: { color: '#64748b', font: { size: 8 } }, min: 0, max: 100 }
                }
            }
        });
    }

    // -------------------------------------------------------------
    // FUTURE SIMULATOR SCENARIO CONTROLLER
    // -------------------------------------------------------------
    const simAtt = document.getElementById('sim-slider-attendance');
    const simAsg = document.getElementById('sim-slider-assignment');
    const simEng = document.getElementById('sim-slider-engagement');

    function updateSliderValuesUI() {
        document.getElementById('sim-val-attendance').textContent = (simAtt.value > 0 ? '+' : '') + simAtt.value + '%';
        document.getElementById('sim-val-assignment').textContent = (simAsg.value > 0 ? '+' : '') + simAsg.value + '%';
        document.getElementById('sim-val-engagement').textContent = (simEng.value > 0 ? '+' : '') + simEng.value + '%';
    }

    async function executeSimulationQuery() {
        updateSliderValuesUI();
        try {
            const res = await fetch(`${API_STUDENT_PROFILE}/${activeStudentTwin}/simulate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    attendance_change: parseFloat(simAtt.value),
                    assignment_change: parseFloat(simAsg.value),
                    engagement_change: parseFloat(simEng.value)
                })
            });
            if (!res.ok) throw new Error();
            const data = await res.json();

            // Populate forecast outputs
            document.getElementById('sim-out-cgpa').textContent = data.simulated_cgpa;
            document.getElementById('sim-out-dropout').textContent = data.dropout_risk_pct + '%';
            document.getElementById('sim-out-recovery').textContent = data.recovery_chance_pct + '%';

        } catch (err) {
            console.error("Simulation failed", err);
        }
    }

    [simAtt, simAsg, simEng].forEach(slider => {
        slider.addEventListener('input', executeSimulationQuery);
    });

    // -------------------------------------------------------------
    // INTERVENTIONS AND INSIGHTS
    // -------------------------------------------------------------
    const interSelect = document.getElementById('intervention-select');
    if (interSelect) interSelect.addEventListener('change', (e) => {
        fetchInterventionRecommendations(e.target.value);
    });

    async function fetchInterventionRecommendations(action) {
        try {
            const res = await fetch(`${API_STUDENT_PROFILE}/${activeStudentTwin}/intervention`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: action })
            });
            if (!res.ok) throw new Error();
            const data = await res.json();

            document.getElementById('rec-title').textContent = data.title;
            document.getElementById('rec-chance').textContent = data.recovery_chance + '%';
            document.getElementById('rec-cgpa').textContent = data.cgpa_impact;
            document.getElementById('rec-stress').textContent = data.stress_impact;
            document.getElementById('rec-reason').textContent = data.reason;

        } catch (err) {
            console.error("Failed to fetch interventions", err);
        }
    }

    async function fetchGenAIInsights() {
        const insightsBox = document.getElementById('genai-insights-box');
        insightsBox.textContent = "Analyzing behavior profiles...";
        try {
            const res = await fetch(`${API_STUDENT_PROFILE}/${activeStudentTwin}/insights`);
            if (!res.ok) throw new Error();
            const data = await res.json();
            insightsBox.textContent = data.insight;
        } catch (err) {
            insightsBox.textContent = "Failed to load explanation models.";
        }
    }

    // -------------------------------------------------------------
    // TAB 3: MULTI-AGENT COACH CHATROOM
    // -------------------------------------------------------------
    const chatInput = document.getElementById('chat-user-input');
    const chatBtn = document.getElementById('btn-send-message');
    const chatMessages = document.getElementById('chat-messages-container');

    function resetCoachChat() {
        chatMessages.innerHTML = `
            <div class="chat-message bot">
                <div class="chat-avatar"><i class="fa-solid fa-robot"></i></div>
                <div class="chat-text">Hi, I'm the classroom behavior coach. Let's look into your twin profile logs together. How can I assist you?</div>
            </div>
        `;
    }
    resetCoachChat();

    if (chatBtn) chatBtn.addEventListener('click', sendMessageToCoach);
    if (chatInput) chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') sendMessageToCoach();
    });

    async function sendMessageToCoach() {
        const msgText = chatInput.value.trim();
        if (!msgText) return;

        // User message bubble
        appendChatBubble(msgText, 'user');
        chatInput.value = "";

        // Simulated loader
        const loadingBubble = appendChatBubble('<i class="fa-solid fa-spinner fa-spin"></i> Reasoning...', 'bot');

        try {
            const res = await fetch(`${API_STUDENT_PROFILE}/${activeStudentTwin}/coach`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: msgText })
            });
            if (!res.ok) throw new Error();
            const data = await res.json();

            // Remove loading bubble
            loadingBubble.remove();

            // Bot response bubble
            appendChatBubble(data.chatbot_response, 'bot');

            // Trigger Agent trace sequentially
            runAgentTraceSequential(data.agents);

        } catch (err) {
            loadingBubble.remove();
            appendChatBubble("Error communicating with Multi-Agent Pipeline.", 'bot');
        }
    }

    function appendChatBubble(text, sender) {
        const div = document.createElement('div');
        div.className = `chat-message ${sender}`;
        const icon = sender === 'bot' ? 'fa-robot' : 'fa-user';
        div.innerHTML = `
            <div class="chat-avatar"><i class="fa-solid ${icon}"></i></div>
            <div class="chat-text">${text}</div>
        `;
        chatMessages.appendChild(div);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        return div;
    }

    function runAgentTraceSequential(agents) {
        const agentKeys = ['analyst', 'predictor', 'alert', 'explainer', 'mentor'];
        
        // Hide all logs first
        document.querySelectorAll('.agent-thought-card').forEach(card => card.classList.add('hide'));
        document.querySelectorAll('.agent-node').forEach(node => node.classList.remove('active'));

        agentKeys.forEach((ag, i) => {
            setTimeout(() => {
                // Highlight Node
                document.querySelectorAll('.agent-node').forEach(node => node.classList.remove('active'));
                const activeNode = document.querySelector(`.agent-node[data-agent="${ag}"]`);
                if (activeNode) activeNode.classList.add('active');

                // Print text in card log
                document.getElementById(`thought-val-${ag}`).textContent = agents[ag] || "Completed evaluation.";

                // Reveal thought card
                const thoughtCard = document.getElementById(`agent-thought-${ag}`);
                thoughtCard.classList.remove('hide');
                thoughtCard.classList.add('highlight');
                setTimeout(() => thoughtCard.classList.remove('highlight'), 800);
            }, i * 600);
        });
    }

    // Node click handlers
    document.querySelectorAll('.agent-node').forEach(node => {
        node.addEventListener('click', () => {
            const ag = node.getAttribute('data-agent');
            document.querySelectorAll('.agent-thought-card').forEach(c => c.classList.add('hide'));
            document.getElementById(`agent-thought-${ag}`).classList.remove('hide');
        });
    });

    // -------------------------------------------------------------
    // TAB 4: UNIVERSAL PREDICTOR CONTROLLER
    // -------------------------------------------------------------
    const sDatasetSelect = document.getElementById('sandbox-dataset-select');
    const sUploadGroup = document.getElementById('sandbox-upload-group');
    const sFileInput = document.getElementById('sandbox-dataset-file');
    const sStatsSummary = document.getElementById('sandbox-stats-summary');
    const sTotalRows = document.getElementById('sandbox-total-rows');
    const sColsCount = document.getElementById('sandbox-cols-count');
    const sPreviewEmpty = document.getElementById('sandbox-preview-empty');
    const sPreviewTable = document.getElementById('sandbox-preview-table');
    const sPreviewThead = document.getElementById('sandbox-preview-thead');
    const sPreviewTbody = document.getElementById('sandbox-preview-tbody');

    const sEpochs = document.getElementById('sandbox-epochs');
    const sLr = document.getElementById('sandbox-lr');
    const sTargetSelect = document.getElementById('sandbox-target-select');
    const sFeaturesCheckboxes = document.getElementById('sandbox-features-checkboxes');
    const sTrainForm = document.getElementById('sandbox-config-form');
    const btnSandboxTrain = document.getElementById('btn-sandbox-train');
    const sTelemetryConsole = document.getElementById('sandbox-telemetry-console');

    const sInferenceLocked = document.getElementById('sandbox-inference-locked-msg');
    const sInferenceFormContainer = document.getElementById('sandbox-inference-form-container');
    const sInferenceForm = document.getElementById('sandbox-inference-form');
    const sDynamicFields = document.getElementById('sandbox-dynamic-fields');
    const sPredictResults = document.getElementById('sandbox-predict-results');
    const sPredictBars = document.getElementById('sandbox-predict-bars');
    const btnSandboxPredict = document.getElementById('btn-sandbox-predict');

    // Slider display listeners
    if (sEpochs) sEpochs.addEventListener('input', (e) => {
        document.getElementById('sandbox-epochs-val').textContent = e.target.value;
    });
    if (sLr) sLr.addEventListener('input', (e) => {
        const val = (parseFloat(e.target.value) / 10000).toFixed(4);
        document.getElementById('sandbox-lr-val').textContent = val;
    });

    // Preset data preview tables
    const presetDataPreview = {
        students: {
            headers: ["StudentID", "Tenure_Months", "Usage_Frequency", "Support_Tickets", "Monthly_Charge", "Churn_Risk"],
            rows: [
                { CustomerID: "CUST-101", Tenure_Months: 18, Usage_Frequency: 45, Support_Tickets: 1, Monthly_Charge: 64.5, Churn_Risk: "Low" },
                { CustomerID: "CUST-102", Tenure_Months: 3, Usage_Frequency: 8, Support_Tickets: 6, Monthly_Charge: 89.9, Churn_Risk: "High" },
                { CustomerID: "CUST-103", Tenure_Months: 24, Usage_Frequency: 82, Support_Tickets: 2, Monthly_Charge: 99.5, Churn_Risk: "Medium" }
            ]
        }
    };

    function renderSandboxPreview(headers, rows) {
        sPreviewEmpty.classList.add('hide');
        sPreviewTable.classList.remove('hide');
        sPreviewThead.innerHTML = `<tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>`;
        sPreviewTbody.innerHTML = rows.map(r => `<tr>${headers.map(h => `<td>${r[h] ?? '--'}</td>`).join('')}</tr>`).join('');
    }

    function setupSandboxSelectors(headers) {
        sTargetSelect.innerHTML = "";
        headers.forEach((h, idx) => {
            const opt = document.createElement('option');
            opt.value = h;
            opt.textContent = h;
            if (idx === headers.length - 1) {
                opt.selected = true;
                sandboxSelectedTarget = h;
            }
            sTargetSelect.appendChild(opt);
        });

        updateSandboxFeaturesList(headers);
    }

    function updateSandboxFeaturesList(headers) {
        sFeaturesCheckboxes.innerHTML = "";
        sandboxSelectedFeatures = [];

        headers.forEach(h => {
            if (h === sandboxSelectedTarget) return;

            const div = document.createElement('div');
            div.className = "checkbox-item";
            div.innerHTML = `
                <input type="checkbox" id="sandfeat-${h}" value="${h}" checked>
                <label for="sandfeat-${h}">${h}</label>
            `;
            sFeaturesCheckboxes.appendChild(div);
            sandboxSelectedFeatures.push(h);

            const inp = div.querySelector('input');
            if (inp) {
                inp.addEventListener('change', (e) => {
                    if (e.target.checked) {
                        sandboxSelectedFeatures.push(e.target.value);
                    } else {
                        sandboxSelectedFeatures = sandboxSelectedFeatures.filter(f => f !== e.target.value);
                    }
                });
            }
        });
    }

    if (sTargetSelect) sTargetSelect.addEventListener('change', (e) => {
        sandboxSelectedTarget = e.target.value;
        if (currentSandboxDataset) {
            updateSandboxFeaturesList(currentSandboxDataset.headers);
        }
    });

    async function loadPresetSandboxDataset() {
        try {
            const res = await fetch(API_SANDBOX_PRESET);
            if (!res.ok) throw new Error();
            const data = await res.json();

            currentSandboxDataset = data;
            sStatsSummary.style.display = "grid";
            sTotalRows.textContent = data.rows_count;
            sColsCount.textContent = data.headers.length;

            renderSandboxPreview(data.headers, data.rows);
            setupSandboxSelectors(data.headers);

            sTelemetryConsole.textContent = "Preset churn dataset ingested successfully. Sandbox target set to '" + sandboxSelectedTarget + "'.";
        } catch (err) {
            sTelemetryConsole.textContent = "Error loading presets dataset.";
        }
    }

    loadPresetSandboxDataset();

    if (sDatasetSelect) sDatasetSelect.addEventListener('change', (e) => {
        const val = e.target.value;
        if (val === 'custom') {
            sUploadGroup.classList.remove('hide');
            sPreviewEmpty.classList.remove('hide');
            sPreviewTable.classList.add('hide');
            sStatsSummary.style.display = "none";
        } else {
            sUploadGroup.classList.add('hide');
            loadPresetSandboxDataset();
        }
    });

    if (sFileInput) sFileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async function(evt) {
            try {
                const content = evt.target.result;
                let parsed = [];
                if (file.name.endsWith('.json')) {
                    parsed = JSON.parse(content);
                } else {
                    const lines = content.split('\n').map(l => l.trim()).filter(Boolean);
                    const headers = lines[0].split(',').map(h => h.trim());
                    parsed = lines.slice(1).map(l => {
                        const vals = l.split(',').map(v => v.trim());
                        const obj = {};
                        headers.forEach((h, i) => {
                            const val = vals[i];
                            obj[h] = isNaN(val) || val === "" ? val : parseFloat(val);
                        });
                        return obj;
                    });
                }

                sTelemetryConsole.textContent = "Sending custom file elements to API validate engine...";
                const res = await fetch(API_SANDBOX_UPLOAD, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(parsed)
                });
                if (!res.ok) throw new Error();
                const data = await res.json();

                currentSandboxDataset = data;
                sStatsSummary.style.display = "grid";
                sTotalRows.textContent = data.rows_count;
                sColsCount.textContent = data.headers.length;

                renderSandboxPreview(data.headers, data.rows);
                setupSandboxSelectors(data.headers);

                sTelemetryConsole.textContent = `File '${file.name}' parsed. Total Rows: ${data.rows_count}. Target set to: ${sandboxSelectedTarget}`;

            } catch (err) {
                sTelemetryConsole.textContent = "Error: Invalid CSV or JSON schema upload rejected.";
            }
        };
        reader.readAsText(file);
    });

    // Train trigger
    if (sTrainForm) sTrainForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (sandboxSelectedFeatures.length === 0) {
            alert("Select at least one feature column (X variable).");
            return;
        }

        const model = document.getElementById('sandbox-model-select').value;
        const optimizer = document.getElementById('sandbox-optimizer-select').value;
        const epochs = parseInt(sEpochs.value);
        const lr = parseFloat(document.getElementById('sandbox-lr-val').textContent);

        btnSandboxTrain.disabled = true;
        btnSandboxTrain.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Fitting Parameters...';
        sTelemetryConsole.textContent = `Model initialization:\nAlgorithm: ${model}\nOptimizer: ${optimizer}\nTarget (Y): ${sandboxSelectedTarget}\nFeatures: ${sandboxSelectedFeatures.join(', ')}\n`;

        let ep = 1;
        const loop = setInterval(() => {
            if (ep <= epochs) {
                const lossVal = (0.68 * Math.pow(0.88, ep) + Math.random() * 0.04).toFixed(4);
                sTelemetryConsole.textContent += `Epoch ${ep}/${epochs} - loss: ${lossVal}\n`;
                sTelemetryConsole.scrollTop = sTelemetryConsole.scrollHeight;
                ep++;
            } else {
                clearInterval(loop);
            }
        }, 120);

        try {
            const res = await fetch(API_SANDBOX_TRAIN, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model_type: model,
                    epochs: epochs,
                    learning_rate: lr,
                    batch_size: 32,
                    optimizer: optimizer,
                    target_column: sandboxSelectedTarget,
                    features: sandboxSelectedFeatures
                })
            });
            if (!res.ok) throw new Error();
            const data = await res.json();

            setTimeout(() => {
                document.getElementById('sandbox-acc').textContent = data.metrics.accuracy + '%';
                document.getElementById('sandbox-f1').textContent = data.metrics.f1_score + '%';
                document.getElementById('sandbox-prec').textContent = data.metrics.precision + '%';
                document.getElementById('sandbox-rec').textContent = data.metrics.recall + '%';

                sTelemetryConsole.textContent += `\nFitting Complete in ${data.metrics.training_time_seconds}s.\nAccuracy: ${data.metrics.accuracy}% | F1: ${data.metrics.f1_score}%`;
                sTelemetryConsole.scrollTop = sTelemetryConsole.scrollHeight;

                renderSandboxLossChart(data.loss_history);
                renderSandboxImportanceChart(data.feature_importance);

                trainedSandboxModelType = model;
                unlockSandboxInference();
            }, epochs * 120 + 200);

        } catch (err) {
            sTelemetryConsole.textContent += "\nError: Fitting pipeline aborted.";
        } finally {
            setTimeout(() => {
                btnSandboxTrain.disabled = false;
                btnSandboxTrain.innerHTML = '<i class="fa-solid fa-dumbbell"></i> Run Sandbox Model';
            }, epochs * 120 + 250);
        }
    });

    function renderSandboxLossChart(history) {
        const labels = history.map(h => `Epoch ${h.epoch}`);
        const loss = history.map(h => h.loss);

        if (sandboxLossChartInstance) {
            sandboxLossChartInstance.destroy();
        }

        const ctx = document.getElementById('sandboxLossChart').getContext('2d');
        sandboxLossChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    data: loss,
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.04)',
                    borderWidth: 1.5,
                    fill: true,
                    pointRadius: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { grid: { display: false }, ticks: { color: '#64748b', font: { size: 8 } } },
                    y: { grid: { color: 'rgba(15,23,42,0.05)' }, ticks: { color: '#64748b', font: { size: 8 } } }
                }
            }
        });
    }

    function renderSandboxImportanceChart(importance) {
        const labels = importance.map(i => i.feature);
        const values = importance.map(i => i.importance);

        if (sandboxImportanceChartInstance) {
            sandboxImportanceChartInstance.destroy();
        }

        const ctx = document.getElementById('importanceChart').getContext('2d');
        sandboxImportanceChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    data: values,
                    backgroundColor: 'rgba(99, 102, 241, 0.85)',
                    borderRadius: 4
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { ticks: { color: '#64748b', font: { size: 8 } }, max: 100 },
                    y: { ticks: { color: '#6366f1', font: { size: 8, weight: '700' } } }
                }
            }
        });
    }

    function unlockSandboxInference() {
        sInferenceLocked.classList.add('hide');
        sInferenceFormContainer.classList.remove('hide');
        sPredictResults.classList.add('hide');

        sDynamicFields.innerHTML = "";
        sandboxSelectedFeatures.forEach(feat => {
            const colSchema = currentSandboxDataset.columns.find(c => c.name === feat) || { type: "numerical", min: 0, max: 100 };
            const wrapper = document.createElement('div');
            wrapper.className = "form-group";

            if (colSchema.type === 'numerical') {
                const min = colSchema.min ?? 0;
                const max = colSchema.max ?? 100;
                const mean = colSchema.mean ?? 50;
                wrapper.innerHTML = `
                    <label>${feat}</label>
                    <input type="number" step="any" min="${min}" max="${max}" value="${mean}" name="${feat}" required>
                `;
            } else {
                wrapper.innerHTML = `
                    <label>${feat}</label>
                    <select name="${feat}">
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                    </select>
                `;
            }
            sDynamicFields.appendChild(wrapper);
        });
    }

    if (sInferenceForm) sInferenceForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const inputs = {};
        const fd = new FormData(sInferenceForm);
        for (let [k, v] of fd.entries()) {
            inputs[k] = isNaN(v) ? v : parseFloat(v);
        }

        btnSandboxPredict.disabled = true;
        btnSandboxPredict.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Evaluating...';

        try {
            const res = await fetch(API_SANDBOX_PREDICT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model_type: trainedSandboxModelType || 'LSTM',
                    features: inputs
                })
            });
            if (!res.ok) throw new Error();
            const data = await res.json();

            sPredictResults.classList.remove('hide');
            sPredictBars.innerHTML = data.predictions.map((p, idx) => {
                const colors = ['bg-green', 'bg-orange', 'bg-red'];
                const color = colors[idx % colors.length];
                const pct = Math.round(p.probability * 100);
                return `
                    <div class="proj-bar-row">
                        <div class="bar-lbl" style="display:flex; justify-content:space-between; margin-bottom: 0.15rem;">
                            <span>${p.class}</span>
                            <strong>${pct}%</strong>
                        </div>
                        <div class="bar-track">
                            <div class="bar-fill ${color}" style="width: ${pct}%;"></div>
                        </div>
                    </div>
                `;
            }).join('');

        } catch (err) {
            alert("Inference calculation failed.");
        } finally {
            btnSandboxPredict.disabled = false;
            btnSandboxPredict.innerHTML = '<i class="fa-solid fa-bolt"></i> Generate Target Forecast';
        }
    });

    // -------------------------------------------------------------
    // BEHAVIOR AI QUERY ASSISTANT CONTROLLER
    // -------------------------------------------------------------
    const queryUserInput = document.getElementById('query-user-input');
    const btnSendQuery = document.getElementById('btn-send-query');
    const queryMessagesContainer = document.getElementById('query-messages-container');
    const queryActiveDomainBadge = document.getElementById('query-active-domain-badge');
    const querySuggestionChips = document.querySelectorAll('.query-suggestions-row .chip-btn');
    const queryRecommendationList = document.getElementById('query-recommendation-list');
    const sandboxDatasetSelect = document.getElementById('sandbox-dataset-select');
    let queryResultChartInstance = null;

    // Sync domain selector label
    if (sandboxDatasetSelect) {
        if (sandboxDatasetSelect) sandboxDatasetSelect.addEventListener('change', (e) => {
            const domainVal = e.target.value;
            const textMap = {
                "students": "Domain: Student Study Loops 🏫",
                "saas": "Domain: SaaS Retention 💻",
                "ecommerce": "Domain: E-Commerce Shopper Trajectories 🛍",
                "gaming": "Domain: Gaming Skill Loops 🎮",
                "custom": "Domain: Custom Upload 📤"
            };
            if (queryActiveDomainBadge) {
                queryActiveDomainBadge.textContent = textMap[domainVal] || "Domain: Universal Dataset 📊";
            }
        });
    }

    // Suggested chip clicks
    querySuggestionChips.forEach(chip => {
        chip.addEventListener('click', () => {
            const q = chip.getAttribute('data-query');
            if (q && queryUserInput) {
                queryUserInput.value = q;
                sendBehaviorQuery(q);
            }
        });
    });

    // Send query trigger
    if (btnSendQuery && queryUserInput) {
        if (btnSendQuery) btnSendQuery.addEventListener('click', () => {
            const q = queryUserInput.value.trim();
            if (q) sendBehaviorQuery(q);
        });

        if (queryUserInput) queryUserInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const q = queryUserInput.value.trim();
                if (q) sendBehaviorQuery(q);
            }
        });
    }

    async function sendBehaviorQuery(queryText) {
        if (!queryText) return;

        // Append User Message to Chat Stream
        appendQueryChatMessage('user', queryText);
        queryUserInput.value = "";

        // Append Loading Message
        const loadingId = appendQueryChatMessage('assistant-loading', 'Analyzing dataset & computing behavior trajectory forecast...');

        const currentDomain = sandboxDatasetSelect ? sandboxDatasetSelect.value : 'students';

        try {
            const res = await fetch('/api/v1/student/query', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    query: queryText,
                    dataset_domain: currentDomain
                })
            });

            // Remove loading message
            const loadingElem = document.getElementById(loadingId);
            if (loadingElem) loadingElem.remove();

            if (!res.ok) throw new Error("Query API error");
            const data = await res.json();

            // Append Assistant Answer
            appendQueryChatMessage('assistant', data.answer);

            // Update Telemetry Callout Boxes
            if (data.metrics && data.metrics.length >= 4) {
                document.getElementById('qstat-1').textContent = data.metrics[0].value;
                document.getElementById('qstat-2').textContent = data.metrics[1].value;
                document.getElementById('qstat-3').textContent = data.metrics[2].value;
                document.getElementById('qstat-4').textContent = data.metrics[3].value;
            }

            // Update Recommendations List
            if (data.recommendations && queryRecommendationList) {
                queryRecommendationList.innerHTML = data.recommendations.map(rec => `
                    <li><i class="fa-solid fa-circle-check text-green"></i> ${rec}</li>
                `).join('');
            }

            // Render Dynamic Chart
            if (data.chart_data) {
                renderQueryResultChart(data.chart_data);
            }

        } catch (err) {
            const loadingElem = document.getElementById(loadingId);
            if (loadingElem) loadingElem.remove();
            appendQueryChatMessage('assistant', '⚠️ Sorry, I encountered an error evaluating your query. Please ensure your backend engine is online.');
        }
    }

    function appendQueryChatMessage(sender, text) {
        const msgDiv = document.createElement('div');
        const uniqueId = 'msg-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
        msgDiv.id = uniqueId;

        if (sender === 'user') {
            msgDiv.className = 'chat-message message-user';
            msgDiv.innerHTML = `
                <div class="message-content">
                    <p>${escapeHtml(text)}</p>
                </div>
                <div class="message-avatar"><i class="fa-solid fa-user"></i></div>
            `;
        } else if (sender === 'assistant-loading') {
            msgDiv.className = 'chat-message message-assistant';
            msgDiv.innerHTML = `
                <div class="message-avatar"><i class="fa-solid fa-spinner fa-spin text-purple"></i></div>
                <div class="message-content">
                    <p><em>${text}</em></p>
                </div>
            `;
        } else {
            msgDiv.className = 'chat-message message-assistant';
            // Simple markdown line replacement for bold and headers
            let formattedText = text
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\n\n/g, '</p><p>')
                .replace(/\n/g, '<br>');

            msgDiv.innerHTML = `
                <div class="message-avatar"><i class="fa-solid fa-brain"></i></div>
                <div class="message-content">
                    <p>${formattedText}</p>
                </div>
            `;
        }

        queryMessagesContainer.appendChild(msgDiv);
        queryMessagesContainer.scrollTop = queryMessagesContainer.scrollHeight;
        return uniqueId;
    }

    function renderQueryResultChart(chartData) {
        const ctx = document.getElementById('queryResultChart');
        if (!ctx) return;

        if (queryResultChartInstance) {
            queryResultChartInstance.destroy();
        }

        const chartTitleElem = document.getElementById('query-chart-title');
        if (chartTitleElem) {
            chartTitleElem.innerHTML = `<i class="fa-solid fa-chart-line"></i> ${chartData.title || 'Behavior Analytics Breakdown'}`;
        }

        const chartType = chartData.type === 'pie' ? 'doughnut' : 'bar';
        const bgColors = [
            'rgba(99, 102, 241, 0.85)',
            'rgba(16, 185, 129, 0.85)',
            'rgba(245, 158, 11, 0.85)',
            'rgba(239, 68, 68, 0.85)',
            'rgba(168, 85, 247, 0.85)'
        ];

        queryResultChartInstance = new Chart(ctx.getContext('2d'), {
            type: chartType,
            data: {
                labels: chartData.labels,
                datasets: [{
                    data: chartData.values,
                    backgroundColor: bgColors.slice(0, chartData.labels.length),
                    borderRadius: chartType === 'bar' ? 4 : 0,
                    borderWidth: 1.5,
                    borderColor: 'rgba(255, 255, 255, 0.6)'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: chartType === 'doughnut',
                        position: 'right',
                        labels: { color: '#475569', font: { family: 'Plus Jakarta Sans', size: 10 } }
                    }
                },
                scales: chartType === 'bar' ? {
                    x: { ticks: { color: '#64748b', font: { size: 9 } } },
                    y: { ticks: { color: '#64748b', font: { size: 9 } } }
                } : {}
            }
        });
    }

    function escapeHtml(str) {
        return str.replace(/[&<>"']/g, function(m) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
        });
    }

    // Initialize Universal EDA Dashboard on initial load
    loadClassroomDashboard();

});
