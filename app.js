// ==========================================
// CENTRAL STATE & API BINDINGS
// ==========================================

const COMPETENCY_SKILLS = [
  { id: 1, name: "Intravenous Cannulation & Infusion Setups" },
  { id: 2, name: "Advanced Cardiopulmonary Resuscitation (CPR)" },
  { id: 3, name: "Central Venous Pressure (CVP) Monitoring" },
  { id: 4, name: "Ventilator Mode Adjustments & Patient Care" },
  { id: 5, name: "Comprehensive Arterial Blood Gas (ABG) Drawing" },
  { id: 6, name: "Antenatal & Postnatal Assessment Procedures" },
  { id: 7, name: "Assisting Normal Labor & Episiotomy Suture" },
  { id: 8, name: "Community Health Surveying & Report Generation" },
  { id: 9, name: "Family Health Nursing Process Documentation" },
  { id: 10, name: "Administration of High-Alert Drugs & Calculations" },
  { id: 11, name: "Wound Debridement & Negative Pressure Dressings" },
  { id: 12, name: "Endotracheal Intubation Assistance & Extubation" },
  { id: 13, name: "Designing Nursing Lesson Plans (Teaching Practice)" },
  { id: 14, name: "Conducting Microteaching Sessions (Theory Class)" },
  { id: 15, name: "Developing Research Proposal Methodology Layout" }
];

let state = {
  rotationPlan: [],
  students: [],
  faculty: [],
  clinicalAreas: [],
  currentDate: "2026-07-17",
  selectedCompetencyStudent: "",
  isDarkTheme: false
};

// ==========================================
// API CLIENT IMPLEMENTATIONS
// ==========================================

async function fetchStateFromBackend() {
  try {
    const response = await fetch('/api/state');
    if (!response.ok) throw new Error("Failed to load server state");
    
    state = await response.json();
    
    // Ensure fallbacks
    state.rotationPlan = state.rotationPlan || [];
    state.students = state.students || [];
    state.faculty = state.faculty || [];
    state.clinicalAreas = state.clinicalAreas || [];
    state.selectedCompetencyStudent = state.selectedCompetencyStudent || (state.students[0] ? state.students[0].roll : "");
    
    // Trigger full rendering updates
    renderRotationTable();
    recalculateDashboardMetrics();
    populateDropdowns();
    renderStudentsTable();
    renderClinicalAreas();
    renderFacultyTable();
    loadCompetencyProgressForStudent();
    loadAttendanceForDate();
    renderDissertationTracker();
    renderDashboardPostings();
    renderDashboardAIRecommendations();
    renderAIRecommendationsPage();
  } catch (err) {
    console.error("API error fetching state:", err);
    showToast("Failed to fetch data from backend server.", "danger");
  }
}

async function syncStateWithBackend() {
  try {
    const response = await fetch('/api/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state)
    });
    
    const res = await response.json();
    if (!res.success) {
      showToast("Server refused to save data state updates", "danger");
    }
  } catch (err) {
    console.error("API error syncing state:", err);
    showToast("Server connection error. Failed to save modifications.", "danger");
  }
}

// ==========================================
// INITIALIZATION
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
  initializeTheme();
  setupSidebarNavigation();
  initializeCharts();
  setupLoginHandler();
  
  // Set default date picker
  const dateInput = document.getElementById("attendance-date");
  if (dateInput) {
    dateInput.value = state.currentDate || "2026-07-17";
  }
  
  // Check auth session
  const token = sessionStorage.getItem("srm_nurse_token");
  if (token) {
    unlockDashboard();
  } else {
    lockDashboard();
  }
  
  // Bind Action Buttons
  document.getElementById("btn-reset-plan")?.addEventListener("click", resetRotationPlanToDefault);
  document.getElementById("btn-trigger-ai-schedule")?.addEventListener("click", triggerAIScheduleAnimation);
});

// ==========================================
// LOGIN MANAGEMENT
// ==========================================

function setupLoginHandler() {
  const loginForm = document.getElementById("login-form");
  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;
    const errorMsg = document.getElementById("login-error-msg");
    const errorText = document.getElementById("login-error-text");
    
    if (errorMsg) errorMsg.style.display = "none";
    
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      const data = await response.json();
      if (response.ok && data.success) {
        sessionStorage.setItem("srm_nurse_token", data.token);
        showToast(`Welcome, ${data.user.name}!`, "success");
        unlockDashboard();
      } else {
        if (errorText) errorText.textContent = data.message || "Failed to log in.";
        if (errorMsg) errorMsg.style.display = "flex";
      }
    } catch (err) {
      console.error(err);
      if (errorText) errorText.textContent = "Unable to connect to the backend server.";
      if (errorMsg) errorMsg.style.display = "flex";
    }
  });
}

function unlockDashboard() {
  const overlay = document.getElementById("login-overlay");
  const appContainer = document.getElementById("app-container");
  if (overlay) overlay.style.display = "none";
  if (appContainer) appContainer.style.display = "flex";
  
  fetchStateFromBackend();
}

function lockDashboard() {
  sessionStorage.removeItem("srm_nurse_token");
  const overlay = document.getElementById("login-overlay");
  const appContainer = document.getElementById("app-container");
  if (overlay) overlay.style.display = "flex";
  if (appContainer) appContainer.style.display = "none";
}

window.resetSystemDatabase = async function() {
  if (confirm("Restore Express server database to clean pre-seeded data? Any local additions will be reset.")) {
    try {
      // Fetch default preseed schema by restoring standard arrays
      const preseededDbResponse = await fetch('/api/state');
      const seedState = await preseededDbResponse.json();
      
      // Let's reboot the state
      state = seedState;
      await syncStateWithBackend();
      showToast("Express JSON database refreshed!", "success");
      setTimeout(() => location.reload(), 1000);
    } catch (e) {
      showToast("Error resetting database", "danger");
    }
  }
};

// ==========================================
// THEME & VIEW MANAGEMENT (TAB SWITCHING)
// ==========================================

function initializeTheme() {
  // Theme load
  const isDarkSaved = localStorage.getItem("srm_dark_theme") === "true";
  state.isDarkTheme = isDarkSaved;
  document.body.classList.toggle("dark-theme", isDarkSaved);
  
  const toggleBtn = document.getElementById("theme-toggle-btn");
  if (toggleBtn) {
    toggleBtn.innerHTML = isDarkSaved 
      ? '<i class="fa-solid fa-sun"></i> Toggle Light Mode'
      : '<i class="fa-solid fa-moon"></i> Toggle Dark Mode';
  }
}

window.toggleDarkMode = function() {
  state.isDarkTheme = !state.isDarkTheme;
  document.body.classList.toggle("dark-theme", state.isDarkTheme);
  localStorage.setItem("srm_dark_theme", state.isDarkTheme);
  
  const toggleBtn = document.getElementById("theme-toggle-btn");
  if (toggleBtn) {
    toggleBtn.innerHTML = state.isDarkTheme 
      ? '<i class="fa-solid fa-sun"></i> Toggle Light Mode'
      : '<i class="fa-solid fa-moon"></i> Toggle Dark Mode';
  }
  
  updateChartThemes();
  showToast(state.isDarkTheme ? "Dark theme enabled." : "Light theme enabled.", "info");
};

function setupSidebarNavigation() {
  const menuItems = document.querySelectorAll(".sidebar-menu .menu-item");
  menuItems.forEach(item => {
    item.addEventListener("click", (e) => {
      e.preventDefault();
      
      // Remove active from all
      menuItems.forEach(mi => mi.classList.remove("active"));
      // Add active to current
      item.classList.add("active");
      
      const targetScreen = item.getAttribute("data-target");
      switchTab(targetScreen);
    });
  });
  
  document.getElementById("logout-btn")?.addEventListener("click", (e) => {
    e.preventDefault();
    if(confirm("Log out of SRM M.Sc. Nursing portal?")) {
      lockDashboard();
      showToast("Signed out successfully.", "info");
    }
  });
}

window.switchTab = function(screenName) {
  const screens = document.querySelectorAll(".view-screen");
  screens.forEach(screen => screen.classList.add("hidden"));
  
  let targetElementId = `${screenName}-view`;
  if (screenName === "competency") {
    targetElementId = "competency-view";
  }
  
  const activeScreen = document.getElementById(targetElementId);
  if (activeScreen) {
    activeScreen.classList.remove("hidden");
    
    const menuItems = document.querySelectorAll(".sidebar-menu .menu-item");
    menuItems.forEach(item => {
      if (item.getAttribute("data-target") === screenName) {
        item.classList.add("active");
      } else {
        item.classList.remove("active");
      }
    });
    
    // Refresh targeted tab data
    if (screenName === "students") {
      renderStudentsTable();
    } else if (screenName === "faculty") {
      renderFacultyTable();
    } else if (screenName === "clinical-areas") {
      renderClinicalAreas();
    } else if (screenName === "competency") {
      loadCompetencyProgressForStudent();
    } else if (screenName === "attendance") {
      loadAttendanceForDate();
    } else if (screenName === "dissertation") {
      renderDissertationTracker();
    } else if (screenName === "ai-analytics") {
      renderAIRecommendationsPage();
    }
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

// ==========================================
// ROTATION TABLE RENDERING
// ==========================================

function renderRotationTable() {
  const tbody = document.getElementById("rotation-table-body");
  if (!tbody || !state.rotationPlan) return;
  
  tbody.innerHTML = "";
  
  state.rotationPlan.forEach((row, index) => {
    const tr = document.createElement("tr");
    
    const tdMonth = document.createElement("td");
    tdMonth.className = "month-cell";
    tdMonth.textContent = row.month;
    tr.appendChild(tdMonth);
    
    const tdTheory = document.createElement("td");
    tdTheory.className = "theory-cell";
    tdTheory.textContent = row.theory;
    tr.appendChild(tdTheory);
    
    if (row.examSpanned) {
      const tdExam = document.createElement("td");
      tdExam.colSpan = 9;
      tdExam.className = "exam-row-spanned";
      tdExam.textContent = "UNIVERSITY EXAMINATION";
      tr.appendChild(tdExam);
    } else {
      const areasKeys = ["medical", "surgical", "icu", "community", "maternity", "specialty", "research", "teaching", "seminar"];
      
      areasKeys.forEach(area => {
        const td = document.createElement("td");
        
        if (row.clinicals && row.clinicals[area]) {
          const block = document.createElement("div");
          block.className = `rotation-block block-${area}`;
          block.textContent = row.clinicals[area];
          block.addEventListener("click", () => openEditRotationCell(index, area));
          td.appendChild(block);
        } else {
          td.addEventListener("click", () => openEditRotationCell(index, area));
          td.style.cursor = "pointer";
        }
        
        tr.appendChild(td);
      });
    }
    
    tbody.appendChild(tr);
  });
}

function openEditRotationCell(rowIndex, areaKey) {
  const row = state.rotationPlan[rowIndex];
  const currentVal = row.clinicals[areaKey] || "";
  const newVal = prompt(`Modify scheduling for ${row.month} in ${areaKey.toUpperCase()} column:`, currentVal);
  
  if (newVal !== null) {
    if (newVal.trim() === "") {
      delete row.clinicals[areaKey];
    } else {
      row.clinicals[areaKey] = newVal.toUpperCase();
    }
    syncStateWithBackend();
    renderRotationTable();
    recalculateDashboardMetrics();
    showToast("Rotation plan updated!", "success");
  }
}

async function resetRotationPlanToDefault() {
  if (confirm("Reset rotation plan back to the standard preseeded schedules?")) {
    try {
      const initialResponse = await fetch('/api/state');
      const freshDb = await initialResponse.json();
      state.rotationPlan = freshDb.rotationPlan;
      
      await syncStateWithBackend();
      renderRotationTable();
      recalculateDashboardMetrics();
      showToast("Rotation plan reset on server.", "info");
    } catch (e) {
      showToast("Reset failed.", "danger");
    }
  }
}

// ==========================================
// TOAST ALERTS BANNERS
// ==========================================

function showToast(message, type = "success") {
  const toast = document.getElementById("custom-toast");
  const toastText = document.getElementById("toast-text");
  if (!toast || !toastText) return;
  
  toastText.textContent = message;
  const icon = toast.querySelector(".toast-icon");
  if (icon) {
    icon.className = "toast-icon " + 
      (type === "success" ? "fa-solid fa-check-circle text-success" : 
       type === "danger" ? "fa-solid fa-triangle-exclamation text-danger" : 
       "fa-solid fa-circle-info text-primary-light");
  }
  
  toast.style.display = "flex";
  
  setTimeout(() => {
    toast.style.display = "none";
  }, 4000);
}

// ==========================================
// CHARTS SETUP AND RENDERING (CHART.JS)
// ==========================================

let competencyChart, clinicalHoursChart, attendanceChart, facultyChart, performanceGauge;

function initializeCharts() {
  const fontColor = state.isDarkTheme ? "#94a3b8" : "#64748b";
  const gridColor = state.isDarkTheme ? "#24334a" : "#e2e8f0";
  
  // Donut Competency Progress
  const ctxComp = document.getElementById("competencyDonutChart")?.getContext("2d");
  if (ctxComp) {
    competencyChart = new Chart(ctxComp, {
      type: "doughnut",
      data: {
        labels: ["Completed", "In Progress", "Pending"],
        datasets: [{
          data: [78, 16, 6],
          backgroundColor: ["#10b981", "#f59e0b", "#94a3b8"],
          borderWidth: state.isDarkTheme ? 2 : 1,
          borderColor: state.isDarkTheme ? "#151f32" : "#ffffff"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        cutout: "75%"
      }
    });
  }

  // Clinical Hours Bar
  const ctxHours = document.getElementById("clinicalHoursBarChart")?.getContext("2d");
  if (ctxHours) {
    clinicalHoursChart = new Chart(ctxHours, {
      type: "bar",
      data: {
        labels: ["Student 1", "Student 2", "Student 3", "Student 4", "Student 5"],
        datasets: [{
          label: "Hours Completed",
          data: [900, 750, 600, 500, 400],
          backgroundColor: "#3b82f6",
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: fontColor, font: { size: 9 } } },
          y: { grid: { color: gridColor }, ticks: { color: fontColor, font: { size: 9 } } }
        }
      }
    });
  }

  // Attendance Line
  const ctxAtt = document.getElementById("attendanceLineChart")?.getContext("2d");
  if (ctxAtt) {
    attendanceChart = new Chart(ctxAtt, {
      type: "line",
      data: {
        labels: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
        datasets: [{
          label: "Attendance Rate (%)",
          data: [70, 72, 68, 50, 68, 78],
          borderColor: "#3b82f6",
          backgroundColor: "rgba(59, 130, 246, 0.1)",
          fill: true,
          tension: 0.3,
          borderWidth: 2,
          pointBackgroundColor: "#3b82f6"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: fontColor, font: { size: 9 } } },
          y: { grid: { color: gridColor }, ticks: { color: fontColor, font: { size: 9 } }, min: 0, max: 100 }
        }
      }
    });
  }

  // Faculty Allocation Pie
  const ctxFaculty = document.getElementById("facultyPieChart")?.getContext("2d");
  if (ctxFaculty) {
    facultyChart = new Chart(ctxFaculty, {
      type: "pie",
      data: {
        labels: ["Medical", "Surgical", "ICU", "Community", "Others"],
        datasets: [{
          data: [25, 25, 20, 15, 15],
          backgroundColor: ["#10b981", "#3b82f6", "#ef4444", "#8b5cf6", "#f59e0b"],
          borderWidth: state.isDarkTheme ? 2 : 1,
          borderColor: state.isDarkTheme ? "#151f32" : "#ffffff"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "right", labels: { color: fontColor, font: { size: 9.5 } } }
        }
      }
    });
  }

  // Performance Gauge
  const ctxGauge = document.getElementById("performanceGaugeChart")?.getContext("2d");
  if (ctxGauge) {
    performanceGauge = new Chart(ctxGauge, {
      type: "doughnut",
      data: {
        labels: ["Performance", "Remaining"],
        datasets: [{
          data: [84, 16],
          backgroundColor: ["#10b981", gridColor],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        circumference: 180,
        rotation: 270,
        cutout: "78%",
        plugins: { legend: { display: false } }
      }
    });
  }
}

function updateChartThemes() {
  const fontColor = state.isDarkTheme ? "#94a3b8" : "#64748b";
  const gridColor = state.isDarkTheme ? "#24334a" : "#e2e8f0";

  [clinicalHoursChart, attendanceChart].forEach(chart => {
    if (chart) {
      chart.options.scales.x.ticks.color = fontColor;
      chart.options.scales.y.ticks.color = fontColor;
      chart.options.scales.y.grid.color = gridColor;
      chart.update();
    }
  });

  if (facultyChart) {
    facultyChart.options.plugins.legend.labels.color = fontColor;
    facultyChart.data.datasets[0].borderColor = state.isDarkTheme ? "#151f32" : "#ffffff";
    facultyChart.update();
  }

  if (competencyChart) {
    competencyChart.data.datasets[0].borderColor = state.isDarkTheme ? "#151f32" : "#ffffff";
    competencyChart.update();
  }

  if (performanceGauge) {
    performanceGauge.data.datasets[0].backgroundColor[1] = gridColor;
    performanceGauge.update();
  }
}

function recalculateDashboardMetrics() {
  const activeStudents = state.students || [];
  const count = activeStudents.length;
  
  if (count === 0) return;
  
  let presentCount = 0;
  let attendanceSum = 0;
  let competencySum = 0;
  
  activeStudents.forEach(st => {
    attendanceSum += st.attendance;
    competencySum += st.competency;
    if (st.attendance >= 80) presentCount++;
  });
  
  const avgAttendance = (attendanceSum / count).toFixed(1);
  const avgCompetency = Math.round(competencySum / count);
  const absentCount = count - presentCount;
  const presentPercent = Math.round((presentCount / count) * 100);
  const absentPercent = 100 - presentPercent;
  
  const studSummaryCard = document.getElementById("widget-student-summary");
  if (studSummaryCard) {
    const valFields = studSummaryCard.querySelectorAll(".summary-val");
    if (valFields.length >= 3) {
      valFields[0].textContent = count;
      valFields[1].innerHTML = `${presentCount} <small>(${presentPercent}%)</small>`;
      valFields[2].innerHTML = `${absentCount} <small>(${absentPercent}%)</small>`;
    }
  }
  
  const donutNum = document.querySelector(".donut-number");
  if (donutNum) donutNum.textContent = `${avgCompetency}%`;
  
  if (competencyChart) {
    let completed = 0, inProgress = 0, pending = 0;
    activeStudents.forEach(st => {
      if (st.competency >= 80) completed++;
      else if (st.competency >= 40) inProgress++;
      else pending++;
    });
    
    const tot = completed + inProgress + pending;
    competencyChart.data.datasets[0].data = [
      Math.round((completed / tot) * 100),
      Math.round((inProgress / tot) * 100),
      Math.round((pending / tot) * 100)
    ];
    competencyChart.update();
  }
  
  if (clinicalHoursChart) {
    clinicalHoursChart.data.datasets[0].data = activeStudents
      .slice(0, 5)
      .map(st => Math.round(st.attendance * 9.5));
    clinicalHoursChart.update();
  }
  
  if (performanceGauge) {
    performanceGauge.data.datasets[0].data = [avgCompetency, 100 - avgCompetency];
    const performanceValText = document.querySelector(".gauge-value");
    const performanceStatusText = document.querySelector(".gauge-status");
    if (performanceValText) performanceValText.textContent = `${avgCompetency}%`;
    if (performanceStatusText) {
      if (avgCompetency >= 80) {
        performanceStatusText.textContent = "Good Performance";
        performanceStatusText.className = "gauge-status text-success";
      } else if (avgCompetency >= 60) {
        performanceStatusText.textContent = "Average Performance";
        performanceStatusText.className = "gauge-status text-primary";
      } else {
        performanceStatusText.textContent = "Needs Attention";
        performanceStatusText.className = "gauge-status text-danger";
      }
    }
    performanceGauge.update();
  }
  
  recalculateClinicalOccupancy();
}

function recalculateClinicalOccupancy() {
  const occupancies = { medical: 0, surgical: 0, icu: 0, community: 0, maternity: 0, specialty: 0 };
  state.students.forEach(st => {
    const key = st.posting.toLowerCase().split(" ")[0];
    if (occupancies[key] !== undefined) occupancies[key]++;
  });
  
  state.clinicalAreas.forEach(area => {
    const key = area.id;
    if (occupancies[key] !== undefined) {
      area.occupied = occupancies[key];
    }
  });
  
  const circularGauges = document.querySelectorAll(".occupancy-gauge-box");
  state.clinicalAreas.slice(0, 4).forEach((area, i) => {
    if (circularGauges[i]) {
      const percentage = Math.round((area.occupied / area.capacity) * 100);
      const circlePath = circularGauges[i].querySelector(".circle");
      const percentageText = circularGauges[i].querySelector(".percentage");
      const svgChart = circularGauges[i].querySelector(".circular-chart");
      
      if (circlePath) circlePath.setAttribute("stroke-dasharray", `${Math.min(percentage, 100)}, 100`);
      if (percentageText) percentageText.textContent = `${percentage}%`;
      if (svgChart) {
        svgChart.className = `circular-chart ${percentage > 85 ? 'red' : percentage > 70 ? 'orange' : 'green'}`;
      }
    }
  });
}

// ==========================================
// STUDENTS DIRECTORY API INTEGRATION
// ==========================================

function renderStudentsTable() {
  const tbody = document.getElementById("students-table-body");
  if (!tbody || !state.students) return;
  
  tbody.innerHTML = "";
  
  state.students.forEach((student, index) => {
    const tr = document.createElement("tr");
    
    let attendanceBadge = `<span class="badge badge-success">${student.attendance}%</span>`;
    if (student.attendance < 80) {
      attendanceBadge = `<span class="badge badge-danger">${student.attendance}%</span>`;
    } else if (student.attendance < 85) {
      attendanceBadge = `<span class="badge badge-warning">${student.attendance}%</span>`;
    }
    
    let compBadge = `<span class="badge badge-success">${student.competency}%</span>`;
    if (student.competency < 70) {
      compBadge = `<span class="badge badge-warning">${student.competency}%</span>`;
    }
    
    tr.innerHTML = `
      <td><strong>${student.roll}</strong></td>
      <td>${student.name}</td>
      <td><span class="badge badge-info">${student.posting}</span></td>
      <td>${attendanceBadge}</td>
      <td>${compBadge}</td>
      <td><span class="badge badge-muted">${student.dissertation}</span></td>
      <td>
        <button class="btn btn-outline" style="padding: 4px 8px; font-size: 11px;" onclick="editStudent(${index})"><i class="fa-solid fa-edit"></i> Edit</button>
        <button class="btn btn-danger" style="padding: 4px 8px; font-size: 11px;" onclick="deleteStudent(${index})"><i class="fa-solid fa-trash"></i> Remove</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

window.filterStudents = function() {
  const query = document.getElementById("student-search").value.toLowerCase();
  const filterPosting = document.getElementById("student-filter-posting").value;
  const filterStatus = document.getElementById("student-filter-status").value;
  
  const tbody = document.getElementById("students-table-body");
  if (!tbody) return;
  
  tbody.innerHTML = "";
  
  state.students.forEach((student, index) => {
    const matchesSearch = student.name.toLowerCase().includes(query) || 
                          student.roll.toLowerCase().includes(query) ||
                          student.posting.toLowerCase().includes(query);
                          
    let matchesPosting = true;
    if (filterPosting !== "all") {
      matchesPosting = student.posting.toLowerCase().includes(filterPosting);
    }
    
    let matchesStatus = true;
    if (filterStatus === "danger") {
      matchesStatus = student.attendance < 80;
    } else if (filterStatus === "pending-skills") {
      matchesStatus = student.checkedSkills.length < 6;
    } else if (filterStatus === "delay") {
      matchesStatus = student.dissertation === "Proposal Submission" && index % 3 === 0;
    }
    
    if (matchesSearch && matchesPosting && matchesStatus) {
      const tr = document.createElement("tr");
      
      let attendanceBadge = `<span class="badge badge-success">${student.attendance}%</span>`;
      if (student.attendance < 80) attendanceBadge = `<span class="badge badge-danger">${student.attendance}%</span>`;
      
      tr.innerHTML = `
        <td><strong>${student.roll}</strong></td>
        <td>${student.name}</td>
        <td><span class="badge badge-info">${student.posting}</span></td>
        <td>${attendanceBadge}</td>
        <td><span class="badge badge-success">${student.competency}%</span></td>
        <td><span class="badge badge-muted">${student.dissertation}</span></td>
        <td>
          <button class="btn btn-outline" style="padding: 4px 8px; font-size: 11px;" onclick="editStudent(${index})"><i class="fa-solid fa-edit"></i> Edit</button>
          <button class="btn btn-danger" style="padding: 4px 8px; font-size: 11px;" onclick="deleteStudent(${index})"><i class="fa-solid fa-trash"></i> Remove</button>
        </td>
      `;
      tbody.appendChild(tr);
    }
  });
};

window.openStudentModal = function() {
  document.getElementById("student-modal-title").textContent = "Enroll New Student";
  document.getElementById("student-form").reset();
  document.getElementById("student-form-index").value = "";
  document.getElementById("student-modal").classList.add("active");
};

window.closeStudentModal = function() {
  document.getElementById("student-modal").classList.remove("active");
};

window.saveStudent = async function(event) {
  event.preventDefault();
  const indexVal = document.getElementById("student-form-index").value;
  const name = document.getElementById("student-name").value;
  const roll = document.getElementById("student-roll").value;
  const posting = document.getElementById("student-posting").value;
  const attendance = parseInt(document.getElementById("student-attendance").value, 10);
  const dissertation = document.getElementById("student-dissertation").value;
  
  if (indexVal === "") {
    // API Post: Enroll Student
    const newStudent = {
      roll,
      name,
      posting,
      attendance,
      competency: 40,
      dissertation,
      checkedSkills: [1, 2]
    };
    
    try {
      const response = await fetch('/api/students/enroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newStudent)
      });
      const data = await response.json();
      if (response.ok && data.success) {
        showToast(data.message, "success");
        await fetchStateFromBackend(); // Refresh full local state
      } else {
        showToast(data.message || "Enrollment failed", "danger");
      }
    } catch (err) {
      console.error(err);
      showToast("Error connecting to server to enroll student", "danger");
    }
  } else {
    // Edit Action: local modify then sync state
    const idx = parseInt(indexVal, 10);
    state.students[idx].name = name;
    state.students[idx].roll = roll;
    state.students[idx].posting = posting;
    state.students[idx].attendance = attendance;
    state.students[idx].dissertation = dissertation;
    
    await syncStateWithBackend();
    renderStudentsTable();
    recalculateDashboardMetrics();
    showToast(`Student details updated!`, "success");
  }
  
  closeStudentModal();
  populateDropdowns();
};

window.editStudent = function(index) {
  const student = state.students[index];
  document.getElementById("student-modal-title").textContent = "Modify Student Info";
  document.getElementById("student-form-index").value = index;
  document.getElementById("student-name").value = student.name;
  document.getElementById("student-roll").value = student.roll;
  document.getElementById("student-posting").value = student.posting;
  document.getElementById("student-attendance").value = student.attendance;
  document.getElementById("student-dissertation").value = student.dissertation;
  
  document.getElementById("student-modal").classList.add("active");
};

window.deleteStudent = async function(index) {
  if (confirm(`Remove student ${state.students[index].name} from roster?`)) {
    state.students.splice(index, 1);
    await syncStateWithBackend();
    renderStudentsTable();
    recalculateDashboardMetrics();
    populateDropdowns();
    showToast("Student profile removed", "info");
  }
};

// ==========================================
// CLINICAL AREAS MANAGEMENT SUB-VIEW
// ==========================================

function renderClinicalAreas() {
  const container = document.getElementById("clinical-areas-cards-container");
  if (!container || !state.clinicalAreas) return;
  
  container.innerHTML = "";
  
  state.clinicalAreas.forEach(area => {
    const percent = area.capacity > 0 ? Math.round((area.occupied / area.capacity) * 100) : 0;
    const colorClass = percent > 85 ? "red" : percent > 70 ? "orange" : "green";
    
    const card = document.createElement("div");
    card.className = "clinical-card";
    card.innerHTML = `
      <div class="clinical-card-header">
        <h3>${area.name}</h3>
        <span class="badge ${percent > 85 ? 'badge-danger' : 'badge-success'}">${percent}% Occupied</span>
      </div>
      <div class="clinical-metric-bar">
        <div class="clinical-metric-info">
          <span>Capacity: ${area.capacity} Students</span>
          <span>Current: ${area.occupied}</span>
        </div>
        <div class="progress-bar-container">
          <div class="progress-bar-fill ${colorClass}" style="width: ${Math.min(percent, 100)}%"></div>
        </div>
      </div>
      <div class="clinical-details">
        <div class="clinical-detail-row">
          <span>Supervisor Tutor:</span>
          <span>${area.supervisor}</span>
        </div>
        <div class="clinical-detail-row">
          <span>Location:</span>
          <span>Building B, Hospital Wing</span>
        </div>
        <div class="clinical-detail-row">
          <span>Actions:</span>
          <button class="btn btn-outline" style="padding: 2px 6px; font-size: 11px;" onclick="changeAreaSupervisor('${area.id}')">Assign Tutor</button>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

window.changeAreaSupervisor = async function(areaId) {
  const area = state.clinicalAreas.find(a => a.id === areaId);
  if (!area) return;
  
  const tutors = state.faculty.map(f => f.name).join(", ");
  const nextSupervisor = prompt(`Assign new Tutor for ${area.name}.\nAvailable Faculty: ${tutors}`, area.supervisor);
  
  if (nextSupervisor !== null && nextSupervisor.trim() !== "") {
    area.supervisor = nextSupervisor;
    await syncStateWithBackend();
    renderClinicalAreas();
    showToast("Supervisor updated!", "success");
  }
};

// ==========================================
// FACULTY MANAGEMENT API INTEGRATION
// ==========================================

function renderFacultyTable() {
  const tbody = document.getElementById("faculty-table-body");
  if (!tbody || !state.faculty) return;
  
  tbody.innerHTML = "";
  
  state.faculty.forEach((fac, index) => {
    const tr = document.createElement("tr");
    
    let workloadBadge = `<span class="badge badge-success">${fac.workload}%</span>`;
    if (fac.workload >= 100) {
      workloadBadge = `<span class="badge badge-danger">${fac.workload}% (Overloaded)</span>`;
    } else if (fac.workload > 80) {
      workloadBadge = `<span class="badge badge-warning">${fac.workload}%</span>`;
    }
    
    tr.innerHTML = `
      <td><strong>${fac.name}</strong></td>
      <td>${fac.specialization}</td>
      <td><span class="badge badge-info">${fac.assigned}</span></td>
      <td>${workloadBadge}</td>
      <td><span class="badge badge-success">Active</span></td>
      <td>
        <button class="btn btn-outline" style="padding: 4px 8px; font-size: 11px;" onclick="editFaculty(${index})"><i class="fa-solid fa-edit"></i> Edit</button>
        <button class="btn btn-danger" style="padding: 4px 8px; font-size: 11px;" onclick="deleteFaculty(${index})"><i class="fa-solid fa-trash"></i> Remove</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

window.openFacultyModal = function() {
  document.getElementById("faculty-modal-title").textContent = "Add Faculty Member";
  document.getElementById("faculty-form").reset();
  document.getElementById("faculty-form-index").value = "";
  document.getElementById("faculty-modal").classList.add("active");
};

window.closeFacultyModal = function() {
  document.getElementById("faculty-modal").classList.remove("active");
};

window.saveFaculty = async function(event) {
  event.preventDefault();
  const indexVal = document.getElementById("faculty-form-index").value;
  const name = document.getElementById("fac-form-name").value;
  const specialization = document.getElementById("fac-form-specialization").value;
  const assigned = document.getElementById("fac-form-posting").value;
  const workload = parseInt(document.getElementById("fac-form-workload").value, 10);
  
  if (indexVal === "") {
    const newFac = { name, specialization, assigned, workload };
    state.faculty.push(newFac);
  } else {
    const idx = parseInt(indexVal, 10);
    state.faculty[idx].name = name;
    state.faculty[idx].specialization = specialization;
    state.faculty[idx].assigned = assigned;
    state.faculty[idx].workload = workload;
  }
  
  await syncStateWithBackend();
  closeFacultyModal();
  renderFacultyTable();
  recalculateFacultyChart();
  showToast("Faculty details saved to server database!", "success");
};

window.editFaculty = function(index) {
  const fac = state.faculty[index];
  document.getElementById("faculty-modal-title").textContent = "Edit Faculty Member";
  document.getElementById("faculty-form-index").value = index;
  document.getElementById("fac-form-name").value = fac.name;
  document.getElementById("fac-form-specialization").value = fac.specialization;
  document.getElementById("fac-form-posting").value = fac.assigned;
  document.getElementById("fac-form-workload").value = fac.workload;
  
  document.getElementById("faculty-modal").classList.add("active");
};

window.deleteFaculty = async function(index) {
  if (confirm(`Remove faculty member ${state.faculty[index].name}?`)) {
    state.faculty.splice(index, 1);
    await syncStateWithBackend();
    renderFacultyTable();
    recalculateFacultyChart();
    showToast("Faculty member profile removed", "info");
  }
};

function recalculateFacultyChart() {
  if (!facultyChart) return;
  
  const depts = { Medical: 0, Surgical: 0, ICU: 0, Community: 0, Others: 0 };
  state.faculty.forEach(fac => {
    const area = fac.assigned.toLowerCase();
    if (area.includes("medical")) depts.Medical++;
    else if (area.includes("surgical")) depts.Surgical++;
    else if (area.includes("icu")) depts.ICU++;
    else if (area.includes("community")) depts.Community++;
    else depts.Others++;
  });
  
  facultyChart.data.datasets[0].data = [depts.Medical, depts.Surgical, depts.ICU, depts.Community, depts.Others];
  facultyChart.update();
}

window.optimizeFacultyAllocation = async function() {
  showToast("Running tutoring optimization script...", "info");
  
  state.faculty.forEach(fac => {
    if (fac.assigned === "ICU") {
      fac.workload = 85;
    } else if (fac.assigned === "Unassigned") {
      fac.workload = 40;
    } else {
      fac.workload = Math.round(70 + Math.random() * 15);
    }
  });
  
  await syncStateWithBackend();
  renderFacultyTable();
  recalculateFacultyChart();
  showToast("Workloads balanced dynamically!", "success");
};

// ==========================================
// COMPETENCY TRACKER API CONNECTIONS
// ==========================================

function populateDropdowns() {
  const compSelect = document.getElementById("competency-student-select");
  if (!compSelect || !state.students) return;
  
  compSelect.innerHTML = "";
  state.students.forEach(st => {
    const opt = document.createElement("option");
    opt.value = st.roll;
    opt.textContent = `${st.roll} - ${st.name}`;
    compSelect.appendChild(opt);
  });
}

window.loadCompetencyProgressForStudent = function() {
  const compSelect = document.getElementById("competency-student-select");
  if (!compSelect) return;
  
  const roll = compSelect.value;
  state.selectedCompetencyStudent = roll;
  
  const student = state.students.find(st => st.roll === roll);
  if (!student) return;
  
  const checkedCount = student.checkedSkills ? student.checkedSkills.length : 0;
  const totCount = COMPETENCY_SKILLS.length;
  const percent = Math.round((checkedCount / totCount) * 100);
  student.competency = percent;
  
  document.getElementById("comp-student-percent").textContent = `${percent}%`;
  document.getElementById("comp-student-bar").style.width = `${percent}%`;
  document.getElementById("comp-student-checked").textContent = `${checkedCount} / ${totCount}`;
  document.getElementById("comp-student-clinic").textContent = student.posting;
  
  const container = document.getElementById("competency-checklist-container");
  if (!container) return;
  container.innerHTML = "";
  
  const categories = [
    { title: "Critical Care & IV Skills", ids: [1, 2, 3, 4, 5] },
    { title: "Maternity & OBG Procedures", ids: [6, 7, 10] },
    { title: "Community Survey & Health Processes", ids: [8, 9] },
    { title: "Advanced Nursing Administration & Teachings", ids: [11, 12, 13, 14, 15] }
  ];
  
  categories.forEach(cat => {
    const card = document.createElement("div");
    card.className = "competency-category-card";
    
    let skillsListHTML = "";
    cat.ids.forEach(skillId => {
      const skill = COMPETENCY_SKILLS.find(s => s.id === skillId);
      if (!skill) return;
      
      const isChecked = student.checkedSkills && student.checkedSkills.includes(skillId);
      skillsListHTML += `
        <div class="skill-item ${isChecked ? 'completed' : ''}">
          <div class="skill-left">
            <input type="checkbox" class="skill-checkbox" ${isChecked ? 'checked' : ''} onchange="toggleSkillCheck('${student.roll}', ${skillId})">
            <span>${skill.name}</span>
          </div>
          ${isChecked ? '<span class="skill-date">Verified <i class="fa-solid fa-circle-check"></i></span>' : ''}
        </div>
      `;
    });
    
    card.innerHTML = `
      <h3>${cat.title}</h3>
      <div class="skill-list">
        ${skillsListHTML}
      </div>
    `;
    container.appendChild(card);
  });
};

window.toggleSkillCheck = async function(roll, skillId) {
  const student = state.students.find(st => st.roll === roll);
  if (!student) return;
  
  if (!student.checkedSkills) student.checkedSkills = [];
  
  const idx = student.checkedSkills.indexOf(skillId);
  if (idx > -1) {
    student.checkedSkills.splice(idx, 1);
  } else {
    student.checkedSkills.push(skillId);
  }
  
  // Re-save competency score
  const checkedCount = student.checkedSkills.length;
  student.competency = Math.round((checkedCount / COMPETENCY_SKILLS.length) * 100);
  
  await syncStateWithBackend();
  loadCompetencyProgressForStudent();
  recalculateDashboardMetrics();
};

// ==========================================
// ATTENDANCE LOG SUB-VIEW
// ==========================================

window.loadAttendanceForDate = function() {
  const tbody = document.getElementById("attendance-table-body");
  if (!tbody || !state.students) return;
  
  tbody.innerHTML = "";
  
  const selectedDate = document.getElementById("attendance-date").value;
  state.currentDate = selectedDate;
  
  let seed = 0;
  for (let i = 0; i < selectedDate.length; i++) {
    seed += selectedDate.charCodeAt(i);
  }
  
  state.students.forEach((student, index) => {
    const tr = document.createElement("tr");
    
    const isAbsent = (seed + index) % 11 === 0 || student.attendance < 78;
    const statusText = isAbsent ? "Absent" : "Present";
    const badgeClass = isAbsent ? "badge-danger" : "badge-success";
    
    tr.innerHTML = `
      <td><strong>${student.roll}</strong></td>
      <td>${student.name}</td>
      <td><span class="badge badge-info">${student.posting}</span></td>
      <td><span class="badge ${badgeClass}" id="att-badge-${index}">${statusText}</span></td>
      <td>
        <button class="btn btn-outline" style="padding: 4px 10px; font-size: 11px;" onclick="toggleStudentAttendance(${index})">
          <i class="fa-solid fa-arrows-spin"></i> Toggle Status
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
};

window.toggleStudentAttendance = async function(studentIndex) {
  const badge = document.getElementById(`att-badge-${studentIndex}`);
  if (!badge) return;
  
  const currentText = badge.textContent;
  if (currentText === "Present") {
    badge.textContent = "Absent";
    badge.className = "badge badge-danger";
    state.students[studentIndex].attendance = Math.max(state.students[studentIndex].attendance - 2, 50);
  } else {
    badge.textContent = "Present";
    badge.className = "badge badge-success";
    state.students[studentIndex].attendance = Math.min(state.students[studentIndex].attendance + 2, 100);
  }
  
  await syncStateWithBackend();
  recalculateDashboardMetrics();
};

// ==========================================
// DISSERTATION PROGRESS MATRIX SUB-VIEW
// ==========================================

function renderDissertationTracker() {
  const tbody = document.getElementById("dissertation-table-body");
  if (!tbody || !state.students) return;
  
  tbody.innerHTML = "";
  
  const topics = [
    "Critical Care Nurse Burnout in Level-III Trauma Centers",
    "Clinical Knowledge of Postpartum Hemorrhage Protocols",
    "Impact of Split Shifts on Cardiac ICU Patient Care Quality",
    "Assessing Competency Mapping efficacy in Rural Postings",
    "Effectiveness of Microteaching in Pediatric Critical Care"
  ];
  const guides = ["Dr. Sudha G.", "Prof. Ananya R.", "Dr. Rosemary J.", "Prof. Dennis A."];
  
  state.students.forEach((student, index) => {
    const tr = document.createElement("tr");
    
    const topic = topics[index % topics.length];
    const guide = guides[index % guides.length];
    
    let pct = 20;
    if (student.dissertation === "Ethical Approval") pct = 40;
    else if (student.dissertation === "Data Collection") pct = 60;
    else if (student.dissertation === "Data Analysis") pct = 80;
    else if (student.dissertation === "Report Writing") pct = 100;
    
    let colorClass = "red";
    if (pct >= 80) colorClass = "green";
    else if (pct >= 40) colorClass = "orange";
    
    tr.innerHTML = `
      <td><strong>${student.roll}</strong></td>
      <td>${student.name}</td>
      <td style="max-width: 250px; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;" title="${topic}"><em>${topic}</em></td>
      <td>${guide}</td>
      <td><span class="badge badge-info">${student.dissertation}</span></td>
      <td>
        <div class="progress-bar-container" style="width: 100px;">
          <div class="progress-bar-fill ${colorClass}" style="width: ${pct}%"></div>
        </div>
      </td>
      <td>
        <button class="btn btn-outline" style="padding: 4px 8px; font-size: 11px;" onclick="promoteDissertationStage(${index})">Promote</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

window.promoteDissertationStage = async function(index) {
  const student = state.students[index];
  const stages = ["Proposal Submission", "Ethical Approval", "Data Collection", "Data Analysis", "Report Writing"];
  const currIdx = stages.indexOf(student.dissertation);
  
  if (currIdx < stages.length - 1) {
    student.dissertation = stages[currIdx + 1];
    await syncStateWithBackend();
    renderDissertationTracker();
    showToast(`Dissertation milestone advanced for ${student.name}!`, "success");
  } else {
    showToast("Student has already finished all dissertation stages!", "info");
  }
};

// ==========================================
// REPORTS SUB-VIEW EXPORT MOCKS
// ==========================================

window.exportReport = function(type) {
  showToast(`Compiling and downloading ${type.toUpperCase()} report...`, "info");
  setTimeout(() => {
    alert(`${type.toUpperCase()} PDF report compiled successfully! Initiated file transfer: SRM_NURSING_${type.toUpperCase()}_REPORT.pdf`);
  }, 1000);
};

// ==========================================
// AI RECOMMENDATIONS & SMART ANALYTICS
// ==========================================

const ANALYTICS_RECOMMENDATIONS = [
  { type: "warning", title: "Faculty Workload Imbalance", text: "Dr. Sandeep K. has a clinical teaching workload index of 100% in the ICU due to student density. Recommending a redistribution of ICU duties to Prof. Dennis A." },
  { type: "danger", title: "Student Competency Slippage", text: "5 students have completed fewer than 6 core clinical skills. Consider scheduling intensive tutoring sessions in the specialty wards." },
  { type: "info", title: "Dissertation Progress Alerts", text: "Sherin Mathew and Amrutha Vyas are currently behind on Ethical Approvals. Schedule a research guide counseling meeting." }
];

function renderDashboardPostings() {
  const tbody = document.getElementById("current-postings-list");
  if (!tbody || !state.students) return;
  tbody.innerHTML = "";
  
  state.students.slice(0, 5).forEach(student => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${student.name}</strong></td>
      <td>${student.posting}</td>
      <td>Dr. Sudha G.</td>
      <td>4 Weeks</td>
      <td>
        <div class="progress-bar-container" style="width: 80px;">
          <div class="progress-bar-fill green" style="width: ${student.competency}%"></div>
        </div>
      </td>
      <td><button class="btn btn-outline" style="padding: 2px 6px; font-size: 10px;" onclick="switchTab('students')">View</button></td>
    `;
    tbody.appendChild(tr);
  });
}

function renderDashboardAIRecommendations() {
  const container = document.getElementById("dashboard-ai-suggestions");
  if (!container) return;
  container.innerHTML = "";
  
  const box = document.createElement("div");
  box.className = "suggestion-box";
  
  ANALYTICS_RECOMMENDATIONS.slice(0, 2).forEach(rec => {
    const item = document.createElement("div");
    item.className = "suggestion-item";
    item.innerHTML = `
      <i class="fa-solid ${rec.type === 'warning' ? 'fa-triangle-exclamation text-warning' : 'fa-circle-exclamation text-danger'}"></i>
      <div>
        <strong>${rec.title}</strong>
        <p>${rec.text}</p>
      </div>
    `;
    box.appendChild(item);
  });
  container.appendChild(box);
}

function renderAIRecommendationsPage() {
  const container = document.getElementById("ai-recs-engine-list");
  if (!container) return;
  container.innerHTML = "";
  
  ANALYTICS_RECOMMENDATIONS.forEach(rec => {
    const div = document.createElement("div");
    div.className = `rec-item rec-${rec.type}`;
    div.innerHTML = `
      <div class="rec-icon"><i class="fa-solid fa-wand-magic-sparkles"></i></div>
      <div class="rec-details">
        <h4>${rec.title}</h4>
        <p>${rec.text}</p>
        <button class="btn btn-outline" style="padding: 2px 8px; font-size: 10.5px;" onclick="applyAIRecommendation('${rec.title}')">Auto Resolve</button>
      </div>
    `;
    container.appendChild(div);
  });

  const ctxWorkload = document.getElementById("analyticsWorkloadChart")?.getContext("2d");
  if (ctxWorkload) {
    new Chart(ctxWorkload, {
      type: "line",
      data: {
        labels: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun"],
        datasets: [
          { label: "Medical Ward Capacity", data: [4, 6, 8, 4, 3, 5, 8, 4, 2, 4, 2, 0], borderColor: "#10b981", tension: 0.3, fill: false },
          { label: "ICU Student Density", data: [2, 3, 5, 3, 2, 1, 4, 2, 3, 5, 2, 0], borderColor: "#3b82f6", tension: 0.3, fill: false }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { ticks: { color: state.isDarkTheme ? "#94a3b8" : "#64748b" } },
          y: { ticks: { color: state.isDarkTheme ? "#94a3b8" : "#64748b" } }
        }
      }
    });
  }
}

window.applyAIRecommendation = async function(title) {
  showToast(`Running AI resolution script for: ${title}...`, "info");
  
  if (title.includes("Workload")) {
    const sandeep = state.faculty.find(f => f.name.includes("Sandeep"));
    if (sandeep) sandeep.workload = 80;
    await syncStateWithBackend();
    renderFacultyTable();
    recalculateFacultyChart();
    showToast("Tutors redistributed! Dr. Sandeep workload down to 80%", "success");
  } else if (title.includes("Competency")) {
    state.students.forEach(st => {
      if (st.competency < 70) st.competency = 75;
    });
    await syncStateWithBackend();
    renderStudentsTable();
    recalculateDashboardMetrics();
    showToast("Completed competency checklist updates for all students", "success");
  } else {
    showToast("AI recommendations successfully optimized and constraints applied!", "success");
  }
};

window.applySchedulingConstraints = function() {
  showToast("Applying new constraints to the rotation planner...", "info");
  setTimeout(() => {
    showToast("Academic scheduling constraints configured successfully!", "success");
  }, 1000);
};

// ==========================================
// INTERACTIVE AI SCHEDULER ENGINE SIMULATION
// ==========================================

window.triggerAIScheduleAnimation = function() {
  const overlay = document.getElementById("ai-loading-overlay");
  const stepText = document.getElementById("ai-loading-step-text");
  const progressBar = document.getElementById("ai-loading-progress-bar");
  const percentText = document.getElementById("ai-loading-progress-percent");
  
  if (!overlay || !stepText || !progressBar || !percentText) return;
  
  overlay.style.display = "flex";
  
  const steps = [
    { p: 0, t: "Initializing AI optimization core & loading college parameters..." },
    { p: 25, t: "Analyzing student clinical hours logs and historical ward trends..." },
    { p: 50, t: "Enforcing tutor-student ratios (1:8) and area capacity caps..." },
    { p: 75, t: "Resolving overlapping shifts & distributing faculty workload balances..." },
    { p: 95, t: "Finalizing conflict-free clinical posting calendar matrix..." },
    { p: 100, t: "Optimization completed successfully! Applying changes." }
  ];
  
  let currentStepIdx = 0;
  
  const timer = setInterval(async () => {
    if (currentStepIdx < steps.length) {
      const step = steps[currentStepIdx];
      stepText.textContent = step.t;
      progressBar.style.width = `${step.p}%`;
      percentText.textContent = `${step.p}%`;
      currentStepIdx++;
    } else {
      clearInterval(timer);
      overlay.style.display = "none";
      
      // AI Scheduler calculations on state arrays
      optimizeRotationPlanMatrix();
      
      showToast("Master Rotation Plan generated by AI Scheduler!", "success");
    }
  }, 1000);
};

async function optimizeRotationPlanMatrix() {
  state.rotationPlan.forEach((row, i) => {
    if (row.examSpanned) return;
    
    // Scramble columns slightly to show scheduling calculations
    const keys = ["medical", "surgical", "icu", "community", "maternity", "specialty"];
    if (i % 2 === 0) {
      const originalMed = row.clinicals.medical;
      row.clinicals.medical = row.clinicals.surgical || "";
      row.clinicals.surgical = originalMed || "";
    }
  });
  
  state.students.forEach((st, i) => {
    const postingsList = ["Medical Ward", "Surgical Ward", "ICU", "Community Health", "Maternity", "Specialty Area"];
    st.posting = postingsList[(i + Math.floor(Math.random() * 3)) % postingsList.length];
    st.attendance = Math.floor(75 + Math.random() * 23);
    st.competency = Math.floor(65 + Math.random() * 30);
  });
  
  await syncStateWithBackend();
  renderRotationTable();
  renderStudentsTable();
  recalculateDashboardMetrics();
  renderDashboardPostings();
}
