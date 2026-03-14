/* ==========================================
   Real Estate AI — Frontend Application
   ========================================== */

const API_BASE = '/api';

// ==========================================
// Tab Navigation
// ==========================================

document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById(`panel-${tab.dataset.tab}`).classList.add('active');
    });
});

// ==========================================
// Health Check
// ==========================================

async function checkHealth() {
    const el = document.getElementById('headerStatus');
    try {
        const res = await fetch(`${API_BASE}/health`);
        const data = await res.json();
        if (data.status === 'ok') {
            el.className = 'header-status online';
            el.innerHTML = `<span class="status-dot"></span><span>System Online — ${data.agents.length} agents ready</span>`;
        }
    } catch {
        el.className = 'header-status offline';
        el.innerHTML = `<span class="status-dot"></span><span>System Offline</span>`;
    }
}
checkHealth();

// ==========================================
// Utility Functions
// ==========================================

function setLoading(btn, loading) {
    if (loading) {
        btn.classList.add('loading');
        btn.dataset.originalText = btn.innerHTML;
        const label = btn.textContent.trim();
        btn.innerHTML = `<span>Processing...</span>`;
        btn.disabled = true;
    } else {
        btn.classList.remove('loading');
        btn.innerHTML = btn.dataset.originalText || btn.innerHTML;
        btn.disabled = false;
    }
}

function showError(container, message) {
    container.innerHTML = `
        <div class="error-card">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
            </svg>
            <div>
                <strong>Error</strong>
                <p style="margin-top:4px; opacity:0.85">${escapeHtml(message)}</p>
            </div>
        </div>
    `;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatValue(val) {
    if (val === null || val === undefined) return '—';
    if (typeof val === 'number') return val.toLocaleString();
    return escapeHtml(String(val));
}

// Simple markdown → HTML converter (for proposals)
function renderMarkdown(text) {
    if (!text) return '';
    return text
        .replace(/^### (.+)$/gm, '<h3>$1</h3>')
        .replace(/^## (.+)$/gm, '<h2>$1</h2>')
        .replace(/^# (.+)$/gm, '<h1>$1</h1>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/^- (.+)$/gm, '<li>$1</li>')
        .replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>')
        .replace(/<\/ul>\s*<ul>/g, '')
        .replace(/^---$/gm, '<hr>')
        .replace(/\n\n/g, '</p><p>')
        .replace(/^(?!<[hulo]|<li|<hr)(.+)$/gm, '<p>$1</p>')
        .replace(/<p><\/p>/g, '');
}

// ==========================================
// Research
// ==========================================

document.getElementById('researchForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('researchBtn');
    const resultsEl = document.getElementById('researchResults');
    const address = document.getElementById('researchAddress').value.trim();
    if (!address) return;

    setLoading(btn, true);
    resultsEl.innerHTML = '';

    try {
        const res = await fetch(`${API_BASE}/research`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ address })
        });

        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        const data = await res.json();
        const r = data.property_research;

        if (!r) {
            showError(resultsEl, 'No research data returned.');
            return;
        }

        // Handle raw_text fallback
        if (r.raw_text) {
            resultsEl.innerHTML = `
                <div class="result-card">
                    <h3>📄 Research Results (Raw)</h3>
                    <div class="result-paragraph">${escapeHtml(r.raw_text)}</div>
                </div>
            `;
            return;
        }

        const confidenceBadge = {
            high: 'badge-success',
            medium: 'badge-warning',
            low: 'badge-danger'
        }[r.research_confidence] || 'badge-info';

        resultsEl.innerHTML = `
            <div class="result-card">
                <h3>
                    🏠 Property Research
                    <span class="badge ${confidenceBadge}">${formatValue(r.research_confidence)} confidence</span>
                </h3>
                <div class="result-grid">
                    <div class="result-item">
                        <span class="result-label">Owner</span>
                        <span class="result-value">${formatValue(r.owner_name)}</span>
                    </div>
                    <div class="result-item">
                        <span class="result-label">Zoning</span>
                        <span class="result-value">${formatValue(r.zoning_type)}</span>
                    </div>
                    <div class="result-item">
                        <span class="result-label">Lot Size</span>
                        <span class="result-value">${r.lot_size_sqft ? r.lot_size_sqft.toLocaleString() + ' sq ft' : '—'}</span>
                    </div>
                    <div class="result-item">
                        <span class="result-label">Current Use</span>
                        <span class="result-value">${formatValue(r.current_use)}</span>
                    </div>
                    <div class="result-item">
                        <span class="result-label">Year Built</span>
                        <span class="result-value">${formatValue(r.year_built)}</span>
                    </div>
                    <div class="result-item">
                        <span class="result-label">Est. Value</span>
                        <span class="result-value">${formatValue(r.estimated_value)}</span>
                    </div>
                </div>

                ${r.development_potential ? `
                <div class="result-section">
                    <h4>Development Potential</h4>
                    <p class="result-paragraph">${escapeHtml(r.development_potential)}</p>
                </div>` : ''}

                ${r.permit_history && r.permit_history.length ? `
                <div class="result-section">
                    <h4>Permit History</h4>
                    <ul class="result-list">
                        ${r.permit_history.map(p => `<li>${escapeHtml(p)}</li>`).join('')}
                    </ul>
                </div>` : ''}

                ${r.nearby_developments && r.nearby_developments.length ? `
                <div class="result-section">
                    <h4>Nearby Developments</h4>
                    <ul class="result-list">
                        ${r.nearby_developments.map(d => `<li>${escapeHtml(d)}</li>`).join('')}
                    </ul>
                </div>` : ''}

                ${r.red_flags && r.red_flags.length ? `
                <div class="result-section">
                    <h4>⚠️ Red Flags</h4>
                    <ul class="result-list">
                        ${r.red_flags.map(f => `<li>${escapeHtml(f)}</li>`).join('')}
                    </ul>
                </div>` : ''}
            </div>
        `;
    } catch (err) {
        showError(resultsEl, err.message);
    } finally {
        setLoading(btn, false);
    }
});

// ==========================================
// Document Upload
// ==========================================

const uploadZone = document.getElementById('uploadZone');
const fileInput = document.getElementById('fileInput');
const fileInfo = document.getElementById('fileInfo');
const fileName = document.getElementById('fileName');
const fileRemove = document.getElementById('fileRemove');
const uploadBtn = document.getElementById('uploadBtn');
let selectedFile = null;

uploadZone.addEventListener('click', () => fileInput.click());

uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadZone.classList.add('drag-over');
});

uploadZone.addEventListener('dragleave', () => {
    uploadZone.classList.remove('drag-over');
});

uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('drag-over');
    if (e.dataTransfer.files.length) {
        selectFile(e.dataTransfer.files[0]);
    }
});

fileInput.addEventListener('change', () => {
    if (fileInput.files.length) {
        selectFile(fileInput.files[0]);
    }
});

fileRemove.addEventListener('click', () => {
    clearFile();
});

function selectFile(file) {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
        alert('Please select a PDF file.');
        return;
    }
    selectedFile = file;
    fileName.textContent = `📄 ${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
    fileInfo.style.display = 'flex';
    uploadZone.style.display = 'none';
    uploadBtn.disabled = false;
}

function clearFile() {
    selectedFile = null;
    fileInput.value = '';
    fileInfo.style.display = 'none';
    uploadZone.style.display = 'flex';
    uploadBtn.disabled = true;
}

document.getElementById('documentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selectedFile) return;
    const btn = document.getElementById('uploadBtn');
    const resultsEl = document.getElementById('documentResults');

    setLoading(btn, true);
    resultsEl.innerHTML = '';

    try {
        const formData = new FormData();
        formData.append('file', selectedFile);

        const res = await fetch(`${API_BASE}/upload-document`, {
            method: 'POST',
            body: formData
        });

        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        const data = await res.json();
        const docs = data.extracted_documents;

        if (!docs || !docs.length) {
            resultsEl.innerHTML = `
                <div class="result-card">
                    <h3>📄 Extraction Complete</h3>
                    <p class="result-paragraph">No structured data could be extracted from this document.</p>
                </div>
            `;
            return;
        }

        resultsEl.innerHTML = docs.map((doc, i) => `
            <div class="result-card">
                <h3>📄 Document ${i + 1}${doc.document_type ? ` — ${escapeHtml(doc.document_type)}` : ''}</h3>
                ${doc.document_summary ? `<p class="result-paragraph">${escapeHtml(doc.document_summary)}</p>` : ''}
                ${doc.key_terms && doc.key_terms.length ? `
                <div class="result-section">
                    <h4>Key Terms</h4>
                    <ul class="result-list">
                        ${doc.key_terms.map(t => `<li>${escapeHtml(typeof t === 'string' ? t : JSON.stringify(t))}</li>`).join('')}
                    </ul>
                </div>` : ''}
            </div>
        `).join('');

        clearFile();
    } catch (err) {
        showError(resultsEl, err.message);
    } finally {
        setLoading(btn, false);
    }
});

// ==========================================
// Compliance Check
// ==========================================

document.getElementById('complianceForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('complianceBtn');
    const resultsEl = document.getElementById('complianceResults');
    const address = document.getElementById('complianceAddress').value.trim();
    const plan = document.getElementById('compliancePlan').value.trim();
    if (!address || !plan) return;

    setLoading(btn, true);
    resultsEl.innerHTML = '';

    try {
        const res = await fetch(`${API_BASE}/compliance-check`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ address, development_plan: plan })
        });

        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        const data = await res.json();
        const c = data.compliance_report;

        if (!c) {
            showError(resultsEl, 'No compliance data returned.');
            return;
        }

        if (c.raw_text) {
            resultsEl.innerHTML = `
                <div class="result-card">
                    <h3>📋 Compliance Report (Raw)</h3>
                    <div class="result-paragraph">${escapeHtml(c.raw_text)}</div>
                </div>
            `;
            return;
        }

        const scoreClass = c.compliance_score >= 70 ? 'score-high' : c.compliance_score >= 40 ? 'score-medium' : 'score-low';
        const riskBadge = {
            low: 'badge-success',
            medium: 'badge-warning',
            high: 'badge-danger',
            critical: 'badge-danger'
        }[c.risk_level] || 'badge-info';

        resultsEl.innerHTML = `
            <div class="result-card">
                <h3>
                    📋 Compliance Report
                    <span class="badge ${c.is_compliant ? 'badge-success' : 'badge-danger'}">
                        ${c.is_compliant ? '✓ Compliant' : '✗ Non-Compliant'}
                    </span>
                    <span class="badge ${riskBadge}">${formatValue(c.risk_level)} risk</span>
                </h3>

                <div class="score-ring">
                    <div class="score-circle ${scoreClass}">${c.compliance_score}</div>
                    <div class="score-label">
                        <span>Compliance Score</span>
                        <span>${c.compliance_score >= 70 ? 'Good standing' : c.compliance_score >= 40 ? 'Needs attention' : 'Critical issues'}</span>
                    </div>
                </div>

                ${c.compliance_notes ? `<p class="result-paragraph">${escapeHtml(c.compliance_notes)}</p>` : ''}

                ${c.violations && c.violations.length ? `
                <div class="result-section">
                    <h4>⚠️ Violations (${c.violations.length})</h4>
                    <table class="violations-table">
                        <thead>
                            <tr><th>Rule</th><th>Description</th><th>Severity</th></tr>
                        </thead>
                        <tbody>
                            ${c.violations.map(v => `
                                <tr>
                                    <td><strong>${escapeHtml(v.rule || '')}</strong></td>
                                    <td>${escapeHtml(v.description || '')}</td>
                                    <td><span class="badge badge-${v.severity === 'high' || v.severity === 'critical' ? 'danger' : v.severity === 'medium' ? 'warning' : 'info'}">${escapeHtml(v.severity || '')}</span></td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>` : ''}

                ${c.required_changes && c.required_changes.length ? `
                <div class="result-section">
                    <h4>Required Changes</h4>
                    <ul class="result-list">
                        ${c.required_changes.map(ch => `<li>${escapeHtml(ch)}</li>`).join('')}
                    </ul>
                </div>` : ''}

                ${c.permits_needed && c.permits_needed.length ? `
                <div class="result-section">
                    <h4>Permits Needed (${c.permits_needed.length})</h4>
                    <div class="result-grid">
                        ${c.permits_needed.map(p => `
                            <div class="result-item" style="padding:12px; background:rgba(255,255,255,0.02); border-radius:8px; border:1px solid var(--border);">
                                <span class="result-label">${escapeHtml(p.department || '')}</span>
                                <span class="result-value">${escapeHtml(p.permit_name || '')}</span>
                                <span style="font-size:0.8rem; color:var(--text-muted); margin-top:4px;">${escapeHtml(p.estimated_cost || '')} · ${escapeHtml(p.estimated_timeline || '')}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>` : ''}

                ${c.environmental_concerns && c.environmental_concerns.length ? `
                <div class="result-section">
                    <h4>🌿 Environmental Concerns</h4>
                    <ul class="result-list">
                        ${c.environmental_concerns.map(ec => `<li>${escapeHtml(ec)}</li>`).join('')}
                    </ul>
                </div>` : ''}
            </div>
        `;
    } catch (err) {
        showError(resultsEl, err.message);
    } finally {
        setLoading(btn, false);
    }
});

// ==========================================
// Full Pipeline
// ==========================================

document.getElementById('pipelineForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('pipelineBtn');
    const resultsEl = document.getElementById('pipelineResults');
    const stepsEl = document.getElementById('pipelineSteps');
    const address = document.getElementById('pipelineAddress').value.trim();
    const plan = document.getElementById('pipelinePlan').value.trim();
    if (!address || !plan) return;

    setLoading(btn, true);
    resultsEl.innerHTML = '';
    stepsEl.style.display = 'flex';

    // Animate steps
    const steps = stepsEl.querySelectorAll('.step');
    steps.forEach(s => { s.classList.remove('active', 'done'); });

    const stepNames = ['research', 'document', 'compliance', 'permit', 'proposal'];
    let currentStep = 0;

    const stepInterval = setInterval(() => {
        if (currentStep > 0) {
            steps[currentStep - 1].classList.remove('active');
            steps[currentStep - 1].classList.add('done');
        }
        if (currentStep < steps.length) {
            steps[currentStep].classList.add('active');
            currentStep++;
        } else {
            clearInterval(stepInterval);
        }
    }, 3000);

    try {
        const res = await fetch(`${API_BASE}/full-pipeline`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ address, development_plan: plan })
        });

        clearInterval(stepInterval);
        steps.forEach(s => { s.classList.remove('active'); s.classList.add('done'); });

        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        const data = await res.json();

        function renderPipelineData(responseData) {
            const stateData = responseData.state || responseData;
            const isPaused = responseData.status === "paused_for_review";
            let html = '';

            if (isPaused) {
                html += `
                    <div class="result-card" style="border-color: var(--warning); box-shadow: 0 0 20px rgba(255,214,0,0.15);">
                        <h3 style="color: var(--warning);">⏳ Human Review Required</h3>
                        <p class="result-paragraph">The LangGraph pipeline paused before generating the final proposal. Please review the validated compliance and permit data below to ensure the AI guardrails worked.</p>
                        <button id="resumePipelineBtn" class="btn btn-primary" style="margin-top: 16px; width: 100%; border-color: var(--warning);">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                            Approve & Generate Proposal
                        </button>
                    </div>
                `;
            }

            // Research results
            if (stateData.property_research) {
                const r = stateData.property_research;
                html += `
                    <div class="result-card">
                        <h3>🏠 Property Research</h3>
                        <div class="result-grid">
                            <div class="result-item"><span class="result-label">Owner</span><span class="result-value">${formatValue(r.owner_name)}</span></div>
                            <div class="result-item"><span class="result-label">Zoning</span><span class="result-value">${formatValue(r.zoning_type)}</span></div>
                            <div class="result-item"><span class="result-label">Lot Size</span><span class="result-value">${r.lot_size_sqft ? r.lot_size_sqft.toLocaleString() + ' sq ft' : '—'}</span></div>
                            <div class="result-item"><span class="result-label">Est. Value</span><span class="result-value">${formatValue(r.estimated_value)}</span></div>
                        </div>
                    </div>
                `;
            }

            // Compliance results
            if (stateData.compliance_report && !stateData.compliance_report.raw_text) {
                const c = stateData.compliance_report;
                const scoreClass = c.compliance_score >= 70 ? 'score-high' : c.compliance_score >= 40 ? 'score-medium' : 'score-low';
                html += `
                    <div class="result-card">
                        <h3>
                            📋 Compliance
                            <span class="badge ${c.is_compliant ? 'badge-success' : 'badge-danger'}">
                                ${c.is_compliant ? '✓ Compliant' : '✗ Non-Compliant'}
                            </span>
                        </h3>
                        <div class="score-ring">
                            <div class="score-circle ${scoreClass}">${c.compliance_score}</div>
                            <div class="score-label">
                                <span>Compliance Score</span>
                                <span>${c.risk_level ? c.risk_level + ' risk' : ''}</span>
                            </div>
                        </div>
                        ${c.compliance_notes ? `<p class="result-paragraph">${escapeHtml(c.compliance_notes)}</p>` : ''}
                    </div>
                `;
            }

            // Permit plan
            if (stateData.permit_plan && !stateData.permit_plan.raw_text) {
                const p = stateData.permit_plan;
                html += `
                    <div class="result-card">
                        <h3>📝 Permit Plan</h3>
                        ${p.total_estimated_cost ? `<p class="result-paragraph"><strong>Total Est. Cost:</strong> ${escapeHtml(p.total_estimated_cost)}</p>` : ''}
                        ${p.total_timeline ? `<p class="result-paragraph"><strong>Timeline:</strong> ${escapeHtml(p.total_timeline)}</p>` : ''}
                        ${p.permits && p.permits.length ? `
                            <div class="result-section">
                                <h4>Required Permits</h4>
                                <ul class="result-list">
                                    ${p.permits.map(pm => `<li>${escapeHtml(typeof pm === 'string' ? pm : (pm.permit_name || pm.name || JSON.stringify(pm)))}</li>`).join('')}
                                </ul>
                            </div>
                        ` : ''}
                    </div>
                `;
            }

            // Investor Proposal
            if (stateData.investor_proposal) {
                html += `
                    <div class="result-card">
                        <h3>💼 Investor Proposal</h3>
                        <div class="proposal-content">${renderMarkdown(stateData.investor_proposal)}</div>
                    </div>
                `;
            }

            // Errors
            if (stateData.errors && stateData.errors.length) {
                html += `
                    <div class="error-card">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                        </svg>
                        <div>
                            <strong>Warnings</strong>
                            ${stateData.errors.map(e => `<p style="margin-top:4px; opacity:0.85">${escapeHtml(e)}</p>`).join('')}
                        </div>
                    </div>
                `;
            }

            resultsEl.innerHTML = html || '<div class="result-card"><h3>Pipeline complete</h3><p class="result-paragraph">No detailed results to display.</p></div>';

            // Bind Resume Button if Paused
            if (isPaused) {
                const resumeBtn = document.getElementById('resumePipelineBtn');
                resumeBtn.addEventListener('click', async () => {
                    setLoading(resumeBtn, true);

                    // Set final step active visually map back to Proposal (step 5)
                    steps[4].classList.add('active');
                    steps[3].classList.remove('active');
                    steps[3].classList.add('done');

                    try {
                        const resumeRes = await fetch(`${API_BASE}/resume-pipeline`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ address })
                        });
                        if (!resumeRes.ok) throw new Error(`Server error: ${resumeRes.status}`);
                        const resumeData = await resumeRes.json();

                        steps[4].classList.remove('active');
                        steps[4].classList.add('done');

                        renderPipelineData(resumeData); // Re-render complete UI
                    } catch (err) {
                        showError(resultsEl, err.message);
                    }
                });
            }
        }

        renderPipelineData(data);

    } catch (err) {
        clearInterval(stepInterval);
        showError(resultsEl, err.message);
    } finally {
        setLoading(btn, false);
    }
});
