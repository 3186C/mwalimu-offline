
// =====================================================
// MWALIMU OFFLINE V2
// Complete Teacher and School Management System
// Primary and Secondary | Offline-first
// =====================================================

document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  // ---------------------------------------------------
  // 1. STORAGE
  // ---------------------------------------------------

  const KEYS = {
    students: "mwalimu_students",
    attendance: "mwalimu_attendance",
    lessons: "mwalimu_lessons",
    schemes: "mwalimu_schemes",
    exams: "mwalimu_exams",
    fees: "mwalimu_fees",
    resources: "mwalimu_resources",
    settings: "mwalimu_settings"
  };

  function load(key, fallback = []) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value ?? fallback;
    } catch (error) {
      console.error("Storage loading error:", key, error);
      return fallback;
    }
  }

  let students = load(KEYS.students);
  let attendance = load(KEYS.attendance);
  let lessons = load(KEYS.lessons);
  let schemes = load(KEYS.schemes);
  let exams = load(KEYS.exams);
  let fees = load(KEYS.fees);
  let resources = load(KEYS.resources);

  let settings = load(KEYS.settings, {
    schoolName: "",
    schoolLevel: "Both",
    teacherName: "",
    grading: {
      EE: 80,
      ME: 65,
      AE: 50
    }
  });

  if (!Array.isArray(students)) students = [];
  if (!Array.isArray(attendance)) attendance = [];
  if (!Array.isArray(lessons)) lessons = [];
  if (!Array.isArray(schemes)) schemes = [];
  if (!Array.isArray(exams)) exams = [];
  if (!Array.isArray(fees)) fees = [];
  if (!Array.isArray(resources)) resources = [];

  if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
    settings = {
      schoolName: "",
      schoolLevel: "Both",
      teacherName: "",
      grading: { EE: 80, ME: 65, AE: 50 }
    };
  }

  if (!settings.grading) {
    settings.grading = { EE: 80, ME: 65, AE: 50 };
  }

  function save(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch (error) {
      alert("Unable to save. Your browser storage may be full.");
      console.error(error);
      return false;
    }
  }

  function persist(name) {
    const data = {
      students,
      attendance,
      lessons,
      schemes,
      exams,
      fees,
      resources
    };

    if (name === "settings") {
      save(KEYS.settings, settings);
    } else {
      save(KEYS[name], data[name]);
    }

    updateDashboard();
  }

  function saveSettings() {
    save(KEYS.settings, settings);
  }

  // ---------------------------------------------------
  // 2. GENERAL HELPERS
  // ---------------------------------------------------

  const $ = id => document.getElementById(id);

  function today() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const uid = () =>
    Date.now().toString() + Math.random().toString(36).slice(2, 7);

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function money(value) {
    return "KSh " + Number(value || 0).toLocaleString("en-KE", {
      maximumFractionDigits: 2
    });
  }

  function emptyMessage(message) {
    return `<p class="empty-message">${esc(message)}</p>`;
  }

  function studentOptions() {
    return students.map(s =>
      `<option value="${esc(s.id)}">
        ${esc(s.admission || "No admission number")} -
        ${esc(s.name)} (${esc(s.studentClass)})
      </option>`
    ).join("");
  }

  function studentById(id) {
    return students.find(s => String(s.id) === String(id));
  }

  function classOptions() {
    return [...new Set(students.map(s => s.studentClass).filter(Boolean))]
      .sort()
      .map(c => `<option value="${esc(c)}">${esc(c)}</option>`)
      .join("");
  }

  function assessmentOptions() {
    return ["Term 1", "Mid-term", "End-term", "Term 2", "Term 3"]
      .map(item => `<option>${item}</option>`)
      .join("");
  }

  function termOptions() {
    return ["Term 1", "Term 2", "Term 3"]
      .map(item => `<option>${item}</option>`)
      .join("");
  }

  function modulePanel(title, content) {
    return `
      <div class="panel module-panel">
        <h3>${esc(title)}</h3>
        ${content}
      </div>
    `;
  }

  function table(headers, rows) {
    if (!rows.length) {
      return emptyMessage("No records available yet.");
    }

    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>${headers.map(h => `<th>${esc(h)}</th>`).join("")}</tr>
          </thead>
          <tbody>${rows.join("")}</tbody>
        </table>
      </div>
    `;
  }

  function safePayments(account) {
    return Array.isArray(account.payments) ? account.payments : [];
  }

  // ---------------------------------------------------
  // 3. DATE AND CONNECTION STATUS
  // ---------------------------------------------------

  if ($("todayDate")) {
    $("todayDate").textContent = new Date().toLocaleDateString("en-KE", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  }

  function updateConnectionStatus() {
    const status = $("connectionStatus");
    if (!status) return;

    status.textContent = navigator.onLine ? "Online" : "Offline mode";
    status.style.color = navigator.onLine ? "#15966b" : "#d97706";
  }

  updateConnectionStatus();

  window.addEventListener("online", updateConnectionStatus);
  window.addEventListener("offline", updateConnectionStatus);

  // ---------------------------------------------------
  // 4. NAVIGATION
  // ---------------------------------------------------

  const pages = [
    "dashboard",
    "students",
    "attendance",
    "lessons",
    "schemes",
    "exams",
    "performance",
    "fees",
    "reports",
    "resources",
    "settings"
  ];

  function showPage(id) {
    pages.forEach(page => {
      const section = $(page);
      if (section) {
        section.classList.toggle("active", page === id);
      }
    });

    document.querySelectorAll(".nav-link").forEach(button => {
      button.classList.toggle("active", button.dataset.page === id);
    });

    const renderers = {
      students: renderStudents,
      attendance: renderAttendance,
      lessons: renderLessons,
      schemes: renderSchemes,
      exams: renderExams,
      performance: renderPerformance,
      fees: renderFees,
      reports: renderReports,
      resources: renderResources,
      settings: renderSettings
    };

    if (renderers[id]) renderers[id]();

    updateDashboard();
  }

  document.querySelectorAll(".nav-link").forEach(button => {
    button.addEventListener("click", () => {
      showPage(button.dataset.page);
    });
  });

  document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => {
      showPage(button.dataset.go);
    });
  });

  // ---------------------------------------------------
  // 5. DASHBOARD
  // ---------------------------------------------------

  function updateDashboard() {
    const counts = {
      studentCount: students.length,
      lessonCount: lessons.length,
      schemeCount: schemes.length,
      examCount: exams.length,
      performanceCount: exams.length,
      feeCount: fees.length
    };

    Object.entries(counts).forEach(([id, value]) => {
      if ($(id)) $(id).textContent = value;
    });

    if ($("storageMessage")) {
      $("storageMessage").textContent =
        "Records are saved locally on this device.";
    }
  }

  // ---------------------------------------------------
  // 6. STUDENT MANAGEMENT
  // ---------------------------------------------------

  function renderStudents(searchTerm = "") {
    const area = $("studentsContent");
    if (!area) return;

    const search = searchTerm.toLowerCase();

    const filtered = students.filter(s =>
      [s.name, s.admission, s.studentClass]
        .some(value =>
          String(value || "").toLowerCase().includes(search)
        )
    );

    area.innerHTML = `
      ${modulePanel("Register New Student", `
        <form id="studentForm" class="app-form">
          <div class="form-grid">

            <label>Admission Number
              <input id="admissionNumber" required placeholder="ADM001">
            </label>

            <label>Student Full Name
              <input id="studentName" required>
            </label>

            <label>School Level
              <select id="studentLevel">
                <option>Primary</option>
                <option>Secondary</option>
              </select>
            </label>

           <label>Class
  <select id="studentClass" required>
    <option value="">Select Class</option>
    <option>PP1</option>
    <option>PP2</option>
    <option>Grade 1</option>
    <option>Grade 2</option>
    <option>Grade 3</option>
    <option>Grade 4</option>
    <option>Grade 5</option>
    <option>Grade 6</option>
    <option>Grade 7</option>
    <option>Grade 8</option>
    <option>Grade 9</option>
    <option>Grade 10</option>
  </select>
</label> 

            <label>Gender
              <select id="studentGender" required>
                <option value="">Select gender</option>
                <option>Male</option>
                <option>Female</option>
              </select>
            </label>

          </div>

          <button class="primary-button" type="submit">
            Save Student
          </button>

          <button class="secondary-button"
            type="button" id="cancelStudentEdit" hidden>
            Cancel Edit
          </button>
        </form>
      `)}

      ${modulePanel("Registered Students", `
        <input id="studentSearch"
          placeholder="Search by name, admission or class..."
          value="${esc(searchTerm)}">

        <p>Total registered: <strong>${students.length}</strong></p>

        ${table(
          ["Admission", "Name", "Level", "Class", "Gender", "Actions"],
          filtered.map(s => `
            <tr>
              <td>${esc(s.admission || "")}</td>
              <td>${esc(s.name || "")}</td>
              <td>${esc(s.level || "Primary")}</td>
              <td>${esc(s.studentClass || "")}</td>
              <td>${esc(s.gender || "")}</td>
              <td>
                <button class="secondary-button"
                  data-edit-student="${esc(s.id)}">Edit</button>

                <button class="danger-button"
                  data-delete-student="${esc(s.id)}">Delete</button>
              </td>
            </tr>
          `)
        )}
      `)}
    `;

    $("studentForm").addEventListener("submit", event => {
      event.preventDefault();

      const id = $("studentForm").dataset.editing || null;
      const admission = $("admissionNumber").value.trim();
      const name = $("studentName").value.trim();
      const studentClass = $("studentClass").value.trim();

      const duplicate = students.find(s =>
        String(s.admission || "").toLowerCase() === admission.toLowerCase() &&
        String(s.id) !== String(id)
      );

      if (duplicate) {
        alert("That admission number is already registered.");
        return;
      }

      const record = {
        admission,
        name,
        studentClass,
        gender: $("studentGender").value,
        level: $("studentLevel").value
      };

      if (id) {
        const index = students.findIndex(s => String(s.id) === String(id));

        if (index !== -1) {
          students[index] = { ...students[index], ...record };
        }
      } else {
        students.push({
          id: uid(),
          ...record,
          createdAt: new Date().toISOString()
        });
      }

      persist("students");
      renderStudents();

      alert("Student record saved.");
    });

    $("studentSearch").addEventListener("input", event => {
      renderStudents(event.target.value);
    });

    $("cancelStudentEdit").addEventListener("click", () => {
      renderStudents();
    });

    area.querySelectorAll("[data-edit-student]").forEach(button => {
      button.addEventListener("click", () => {
        const s = studentById(button.dataset.editStudent);
        if (!s) return;

        $("admissionNumber").value = s.admission || "";
        $("studentName").value = s.name || "";
        $("studentClass").value = s.studentClass || "";
        $("studentGender").value = s.gender || "";
        $("studentLevel").value = s.level || "Primary";

        $("studentForm").dataset.editing = s.id;

        $("studentForm").querySelector('[type="submit"]').textContent =
          "Update Student";

        $("cancelStudentEdit").hidden = false;

        $("studentForm").scrollIntoView({ behavior: "smooth" });
      });
    });

    area.querySelectorAll("[data-delete-student]").forEach(button => {
      button.addEventListener("click", () => {
        if (!confirm("Delete this student record?")) return;

        students = students.filter(
          s => String(s.id) !== String(button.dataset.deleteStudent)
        );

        persist("students");
        renderStudents();
      });
    });
  }

  // ---------------------------------------------------
  // 7. ATTENDANCE
  // ---------------------------------------------------

  function renderAttendance() {
    const area = $("attendanceContent");
    if (!area) return;

    area.innerHTML = `
      ${modulePanel("Daily Attendance", `
        <form id="attendanceForm" class="app-form">

          <div class="form-grid">
            <label>Date
              <input id="attendanceDate"
                type="date" value="${today()}" required>
            </label>

            <label>Class
              <select id="attendanceClass" required>
                <option value="">Select class</option>
                ${classOptions()}
              </select>
            </label>
          </div>

          <div id="attendanceLearners">
            ${emptyMessage("Choose a class to load learners.")}
          </div>

          <button class="primary-button" type="submit">
            Save Attendance
          </button>
        </form>
      `)}

      ${modulePanel("Attendance Records", `
        <p>Saved attendance sessions: ${attendance.length}</p>

        ${table(
          ["Date", "Class", "Present", "Absent", "Late"],
          attendance.map(record => {
            const entries = Array.isArray(record.entries)
              ? record.entries : [];

            return `
              <tr>
                <td>${esc(record.date)}</td>
                <td>${esc(record.className)}</td>
                <td>${entries.filter(e => e.status === "Present").length}</td>
                <td>${entries.filter(e => e.status === "Absent").length}</td>
                <td>${entries.filter(e => e.status === "Late").length}</td>
              </tr>
            `;
          })
        )}
      `)}
    `;

    $("attendanceClass").addEventListener("change", loadAttendanceLearners);
    $("attendanceDate").addEventListener("change", loadAttendanceLearners);

    function loadAttendanceLearners() {
      const className = $("attendanceClass").value;
      const date = $("attendanceDate").value;

      const learners = students.filter(
        s => s.studentClass === className
      );

      const existing = attendance.find(a =>
        a.date === date && a.className === className
      );

      const savedEntries = existing && Array.isArray(existing.entries)
        ? existing.entries : [];

      $("attendanceLearners").innerHTML = learners.length
        ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Learner</th><th>Status</th></tr>
              </thead>

              <tbody>
                ${learners.map(s => {
                  const saved = savedEntries.find(
                    e => String(e.studentId) === String(s.id)
                  );

                  const status = saved ? saved.status : "Present";

                  return `
                    <tr>
                      <td>${esc(s.name)}</td>
                      <td>
                        <select class="attendance-status"
                          data-student="${esc(s.id)}">
                          <option ${status === "Present" ? "selected" : ""}>
                            Present
                          </option>
                          <option ${status === "Absent" ? "selected" : ""}>
                            Absent
                          </option>
                          <option ${status === "Late" ? "selected" : ""}>
                            Late
                          </option>
                        </select>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        `
        : emptyMessage("No students registered in this class.");
    }

    $("attendanceForm").addEventListener("submit", event => {
      event.preventDefault();

      const className = $("attendanceClass").value;
      const date = $("attendanceDate").value;

      if (!className || !date) {
        alert("Please select a class and date.");
        return;
      }

      const entries = [...area.querySelectorAll(".attendance-status")]
        .map(input => ({
          studentId: input.dataset.student,
          status: input.value
        }));

      if (!entries.length) {
        alert("There are no learners to record.");
        return;
      }

      const existing = attendance.findIndex(a =>
        a.date === date && a.className === className
      );

      const record = {
        id: existing >= 0 ? attendance[existing].id : uid(),
        date,
        className,
        entries
      };

      if (existing >= 0) {
        attendance[existing] = record;
      } else {
        attendance.push(record);
      }

      persist("attendance");
      renderAttendance();

      alert("Attendance saved.");
    });
  }

  // ---------------------------------------------------
  // 8. LESSON PLANS
  // ---------------------------------------------------

  function renderLessons() {
    const area = $("lessonsContent");
    if (!area) return;

    area.innerHTML = `
      ${modulePanel("Create Lesson Plan", `
        <form id="lessonForm" class="app-form">

          <div class="form-grid">
            <label>Date
              <input type="date" id="lessonDate"
                value="${today()}" required>
            </label>

            <label>Class
              <input id="lessonClass" required
                placeholder="Grade 5 or Form 2">
            </label>

            <label>Subject
              <input id="lessonSubject" required>
            </label>

            <label>Term
              <select id="lessonTerm">${termOptions()}</select>
            </label>

            <label>Week
              <input id="lessonWeek" type="number" min="1" max="20">
            </label>

            <label>Topic
              <input id="lessonTopic" required>
            </label>
          </div>

          <label>Learning Objectives
            <textarea id="lessonObjectives" required></textarea>
          </label>

          <label>Learning Activities
            <textarea id="lessonActivities"></textarea>
          </label>

          <label>Resources
            <textarea id="lessonResources"></textarea>
          </label>

          <label>Assessment
            <textarea id="lessonAssessment"></textarea>
          </label>

          <button class="primary-button">Save Lesson Plan</button>
        </form>
      `)}

      ${modulePanel("Saved Lesson Plans", table(
        ["Date", "Class", "Subject", "Topic", "Term", "Action"],
        lessons.map(l => `
          <tr>
            <td>${esc(l.date)}</td>
            <td>${esc(l.className)}</td>
            <td>${esc(l.subject)}</td>
            <td>${esc(l.topic)}</td>
            <td>${esc(l.term)}</td>
            <td>
              <button class="danger-button"
                data-delete-lesson="${esc(l.id)}">Delete</button>
            </td>
          </tr>
        `)
      ))}
    `;

    $("lessonForm").addEventListener("submit", event => {
      event.preventDefault();

      lessons.push({
        id: uid(),
        date: $("lessonDate").value,
        className: $("lessonClass").value.trim(),
        subject: $("lessonSubject").value.trim(),
        term: $("lessonTerm").value,
        week: $("lessonWeek").value,
        topic: $("lessonTopic").value.trim(),
        objectives: $("lessonObjectives").value.trim(),
        activities: $("lessonActivities").value.trim(),
        resources: $("lessonResources").value.trim(),
        assessment: $("lessonAssessment").value.trim()
      });

      persist("lessons");
      renderLessons();

      alert("Lesson plan saved.");
    });

    area.querySelectorAll("[data-delete-lesson]").forEach(button => {
      button.addEventListener("click", () => {
        if (!confirm("Delete this lesson plan?")) return;

        lessons = lessons.filter(
          l => String(l.id) !== String(button.dataset.deleteLesson)
        );

        persist("lessons");
        renderLessons();
      });
    });
  }

  // ---------------------------------------------------
  // 9. SCHEMES OF WORK
  // ---------------------------------------------------

  function renderSchemes() {
    const area = $("schemesContent");
    if (!area) return;

    area.innerHTML = `
      ${modulePanel("Create Scheme of Work Entry", `
        <form id="schemeForm" class="app-form">

          <div class="form-grid">
            <label>Class
              <input id="schemeClass" required>
            </label>

            <label>Subject
              <input id="schemeSubject" required>
            </label>

            <label>Term
              <select id="schemeTerm">${termOptions()}</select>
            </label>

            <label>Week
              <input id="schemeWeek" type="number" min="1" required>
            </label>

            <label>Topic
              <input id="schemeTopic" required>
            </label>

            <label>Duration
              <input id="schemeDuration" placeholder="e.g. 4 lessons">
            </label>
          </div>

          <label>Specific Learning Outcomes
            <textarea id="schemeOutcomes"></textarea>
          </label>

          <label>Learning Experiences
            <textarea id="schemeExperiences"></textarea>
          </label>

          <label>Resources
            <textarea id="schemeResources"></textarea>
          </label>

          <label>Remarks
            <textarea id="schemeRemarks"></textarea>
          </label>

          <button class="primary-button">Save Scheme Entry</button>
        </form>
      `)}

      ${modulePanel("Scheme of Work Records", table(
        ["Class", "Subject", "Term", "Week", "Topic", "Action"],
        schemes.map(s => `
          <tr>
            <td>${esc(s.className)}</td>
            <td>${esc(s.subject)}</td>
            <td>${esc(s.term)}</td>
            <td>${esc(s.week)}</td>
            <td>${esc(s.topic)}</td>
            <td>
              <button class="danger-button"
                data-delete-scheme="${esc(s.id)}">Delete</button>
            </td>
          </tr>
        `)
      ))}
    `;

    $("schemeForm").addEventListener("submit", event => {
      event.preventDefault();

      schemes.push({
        id: uid(),
        className: $("schemeClass").value.trim(),
        subject: $("schemeSubject").value.trim(),
        term: $("schemeTerm").value,
        week: $("schemeWeek").value,
        topic: $("schemeTopic").value.trim(),
        duration: $("schemeDuration").value.trim(),
        outcomes: $("schemeOutcomes").value.trim(),
        experiences: $("schemeExperiences").value.trim(),
        resources: $("schemeResources").value.trim(),
        remarks: $("schemeRemarks").value.trim()
      });

      persist("schemes");
      renderSchemes();

      alert("Scheme entry saved.");
    });

    area.querySelectorAll("[data-delete-scheme]").forEach(button => {
      button.addEventListener("click", () => {
        if (!confirm("Delete this scheme entry?")) return;

        schemes = schemes.filter(
          s => String(s.id) !== String(button.dataset.deleteScheme)
        );

        persist("schemes");
        renderSchemes();
      });
    });
  }

  // ---------------------------------------------------
  // 10. EXAMS AND MARKS
  // ---------------------------------------------------

  function renderExams() {
    const area = $("examsContent");
    if (!area) return;

    area.innerHTML = `
      ${modulePanel("Enter Examination Marks", `
        <form id="examForm" class="app-form">

          <div class="form-grid">
            <label>Learner
              <select id="examStudent" required>
                <option value="">Select learner</option>
                ${studentOptions()}
              </select>
            </label>

            <label>Subject
              <input id="examSubject" required>
            </label>

            <label>Assessment
              <select id="examAssessment">
                ${assessmentOptions()}
              </select>
            </label>

            <label>Year
              <input id="examYear" type="number"
                value="${new Date().getFullYear()}" required>
            </label>

            <label>Marks Scored
              <input id="examMark" type="number"
                min="0" step="0.01" required>
            </label>

            <label>Maximum Marks
              <input id="examMaximum" type="number"
                min="1" value="100" required>
            </label>
          </div>

          <button class="primary-button">Save Marks</button>
        </form>
      `)}

      ${modulePanel("Examination Records", table(
        ["Learner", "Class", "Subject", "Assessment", "Year", "Score", "Rating", "Action"],
        exams.map(e => {
          const s = studentById(e.studentId);

          return `
            <tr>
              <td>${esc(s?.name || "Unknown learner")}</td>
              <td>${esc(s?.studentClass || "")}</td>
              <td>${esc(e.subject)}</td>
              <td>${esc(e.assessment)}</td>
              <td>${esc(e.year || "")}</td>
              <td>${Number(e.mark || 0)}/${Number(e.maximum || 0)}</td>
              <td>${rating(e.percentage)}</td>
              <td>
                <button class="danger-button"
                  data-delete-exam="${esc(e.id)}">Delete</button>
              </td>
            </tr>
          `;
        })
      ))}
    `;

    $("examForm").addEventListener("submit", event => {
      event.preventDefault();

      const mark = Number($("examMark").value);
      const maximum = Number($("examMaximum").value);

      if (
        !Number.isFinite(mark) ||
        !Number.isFinite(maximum) ||
        maximum <= 0 ||
        mark < 0 ||
        mark > maximum
      ) {
        alert("Enter a valid mark between zero and the maximum score.");
        return;
      }

      const percentage = mark / maximum * 100;

      exams.push({
        id: uid(),
        studentId: $("examStudent").value,
        subject: $("examSubject").value.trim(),
        assessment: $("examAssessment").value,
        year: $("examYear").value,
        mark,
        maximum,
        percentage,
        createdAt: new Date().toISOString()
      });

      persist("exams");
      renderExams();

      alert("Examination mark saved.");
    });

    area.querySelectorAll("[data-delete-exam]").forEach(button => {
      button.addEventListener("click", () => {
        if (!confirm("Delete this examination record?")) return;

        exams = exams.filter(
          e => String(e.id) !== String(button.dataset.deleteExam)
        );

        persist("exams");
        renderExams();
      });
    });
  }

  // ---------------------------------------------------
  // 11. PERFORMANCE TRACKER
  // ---------------------------------------------------

  function rating(percentage) {
    const bands = settings.grading || {
      EE: 80,
      ME: 65,
      AE: 50
    };

    const score = Number(percentage);

    if (!Number.isFinite(score)) return "N/A";
    if (score >= Number(bands.EE)) return "EE";
    if (score >= Number(bands.ME)) return "ME";
    if (score >= Number(bands.AE)) return "AE";

    return "BE";
  }

  function renderPerformance() {
    const area = $("performanceContent");
    if (!area) return;

    const performanceRows = exams.map(e => {
      const s = studentById(e.studentId);

      return `
        <tr>
          <td>${esc(s?.name || "Unknown learner")}</td>
          <td>${esc(s?.studentClass || "")}</td>
          <td>${esc(e.subject)}</td>
          <td>${esc(e.assessment)}</td>
          <td>${esc(e.year || "")}</td>
          <td>${Number(e.percentage || 0).toFixed(1)}%</td>
          <td><strong>${rating(e.percentage)}</strong></td>
        </tr>
      `;
    });

    area.innerHTML = `
      ${modulePanel("Learner Performance", `
        <p>
          Ratings are calculated using the grading boundaries configured
          in Settings.
        </p>

        ${table(
          ["Learner", "Class", "Subject", "Assessment", "Year", "Percentage", "Rating"],
          performanceRows
        )}
      `)}

      ${modulePanel("Compare Assessment Progress", `
        <form id="performanceCompare" class="app-form">

          <div class="form-grid">
            <label>Learner
              <select id="compareStudent" required>
                <option value="">Select learner</option>
                ${studentOptions()}
              </select>
            </label>

            <label>Subject
              <input id="compareSubject" required>
            </label>

            <label>Academic Year
              <input id="compareYear" type="number"
                value="${new Date().getFullYear()}" required>
            </label>
          </div>

          <button class="primary-button">Compare Results</button>
        </form>

        <div id="comparisonResult"></div>
      `)}
    `;

    $("performanceCompare").addEventListener("submit", event => {
      event.preventDefault();

      const studentId = $("compareStudent").value;
      const subject = $("compareSubject").value.trim().toLowerCase();
      const year = $("compareYear").value;

      const order = [
        "Term 1",
        "Mid-term",
        "End-term",
        "Term 2",
        "Term 3"
      ];

      const records = exams
        .filter(e =>
          String(e.studentId) === String(studentId) &&
          String(e.subject || "").toLowerCase() === subject &&
          String(e.year) === String(year)
        )
        .sort((a, b) =>
          order.indexOf(a.assessment) - order.indexOf(b.assessment)
        );

      if (!records.length) {
        $("comparisonResult").innerHTML =
          emptyMessage("No results found for this learner, subject and year.");
        return;
      }

      const rows = records.map(e => `
        <tr>
          <td>${esc(e.assessment)}</td>
          <td>${Number(e.percentage || 0).toFixed(1)}%</td>
          <td>${rating(e.percentage)}</td>
        </tr>
      `);

      const first = records[0];
      const last = records[records.length - 1];
      const difference = Number(last.percentage) - Number(first.percentage);

      let progress = "No change";

      if (difference > 0) progress = "Improved";
      if (difference < 0) progress = "Declined";

      $("comparisonResult").innerHTML = `
        <h3>Progress Comparison</h3>

        ${table(["Assessment", "Score", "Rating"], rows)}

        <p>
          Change from first to latest recorded assessment:
          <strong>
            ${difference > 0 ? "+" : ""}${difference.toFixed(1)}
            percentage points
          </strong>
        </p>

        <p>Progress: <strong>${progress}</strong></p>
      `;
    });
  }

  // ---------------------------------------------------
  // 12. SCHOOL FEES PORTAL
  // ---------------------------------------------------

  function accountBalance(account) {
    const payments = safePayments(account);

    return Number(account.expected || 0) -
      payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  }

  function renderFees() {
    const area = $("feesContent");
    if (!area) return;

    const totalExpected = fees.reduce(
      (sum, f) => sum + Number(f.expected || 0), 0
    );

    const totalPaid = fees.reduce((sum, f) =>
      sum + safePayments(f).reduce(
        (a, p) => a + Number(p.amount || 0), 0
      ), 0
    );

    area.innerHTML = `
      ${modulePanel("Fees Summary", `
        <div class="stat-grid">
          <div class="stat-card">
            <p>Total Expected</p>
            <h2>${money(totalExpected)}</h2>
          </div>

          <div class="stat-card">
            <p>Total Paid</p>
            <h2>${money(totalPaid)}</h2>
          </div>

          <div class="stat-card">
            <p>Outstanding</p>
            <h2>${money(totalExpected - totalPaid)}</h2>
          </div>
        </div>
      `)}

      ${modulePanel("Create or Update Fee Account", `
        <form id="feeAccountForm" class="app-form">

          <div class="form-grid">
            <label>Learner
              <select id="feeStudent" required>
                <option value="">Select learner</option>
                ${studentOptions()}
              </select>
            </label>

            <label>Academic Year
              <input id="feeYear" type="number"
                value="${new Date().getFullYear()}" required>
            </label>

            <label>Term
              <select id="feeTerm">${termOptions()}</select>
            </label>

            <label>Expected Fees (KSh)
              <input id="feeExpected" type="number"
                min="0" step="0.01" required>
            </label>
          </div>

          <button class="primary-button">Save Fee Account</button>
        </form>
      `)}

      ${modulePanel("Record Fee Payment", `
        <form id="feePaymentForm" class="app-form">

          <div class="form-grid">
            <label>Fee Account
              <select id="paymentAccount" required>
                <option value="">Select fee account</option>

                ${fees.map(f => {
                  const s = studentById(f.studentId);

                  return `
                    <option value="${esc(f.id)}">
                      ${esc(s?.name || "Unknown")} -
                      ${esc(f.term)} - ${esc(f.year)}
                    </option>
                  `;
                }).join("")}
              </select>
            </label>

            <label>Payment Amount (KSh)
              <input id="paymentAmount" type="number"
                min="0.01" step="0.01" required>
            </label>

            <label>Payment Date
              <input id="paymentDate" type="date"
                value="${today()}" required>
            </label>

            <label>Receipt Number
              <input id="paymentReceipt" required>
            </label>

            <label>Payment Method
              <select id="paymentMethod">
                <option>Cash</option>
                <option>Bank</option>
                <option>M-Pesa recorded manually</option>
                <option>Other</option>
              </select>
            </label>
          </div>

          <button class="primary-button">Record Payment</button>
        </form>
      `)}

      ${modulePanel("Fee Accounts", table(
        ["Learner", "Class", "Year", "Term", "Expected", "Paid", "Balance", "Statement"],
        fees.map(f => {
          const s = studentById(f.studentId);

          const paid = safePayments(f).reduce(
            (sum, p) => sum + Number(p.amount || 0), 0
          );

          return `
            <tr>
              <td>${esc(s?.name || "Unknown learner")}</td>
              <td>${esc(s?.studentClass || "")}</td>
              <td>${esc(f.year)}</td>
              <td>${esc(f.term)}</td>
              <td>${money(f.expected)}</td>
              <td>${money(paid)}</td>
              <td>${money(accountBalance(f))}</td>
              <td>
                <button class="secondary-button"
                  data-fee-statement="${esc(f.id)}">Print</button>
              </td>
            </tr>
          `;
        })
      ))}
    `;

    $("feeAccountForm").addEventListener("submit", event => {
      event.preventDefault();

      const studentId = $("feeStudent").value;
      const year = $("feeYear").value;
      const term = $("feeTerm").value;
      const expected = Number($("feeExpected").value);

      if (!studentId || !Number.isFinite(expected) || expected < 0) {
        alert("Please enter valid fee account details.");
        return;
      }

      const existing = fees.find(f =>
        String(f.studentId) === String(studentId) &&
        String(f.year) === String(year) &&
        f.term === term
      );

      if (existing) {
        existing.expected = expected;

        if (!Array.isArray(existing.payments)) {
          existing.payments = [];
        }
      } else {
        fees.push({
          id: uid(),
          studentId,
          year,
          term,
          expected,
          payments: []
        });
      }

      persist("fees");
      renderFees();

      alert("Fee account saved.");
    });

    $("feePaymentForm").addEventListener("submit", event => {
      event.preventDefault();

      const account = fees.find(
        f => String(f.id) === String($("paymentAccount").value)
      );

      if (!account) {
        alert("Select a valid fee account.");
        return;
      }

      const amount = Number($("paymentAmount").value);

      if (!Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid payment amount.");
        return;
      }

      if (amount > accountBalance(account)) {
        if (!confirm(
          "This payment is greater than the outstanding balance. Continue?"
        )) {
          return;
        }
      }

      const receipt = $("paymentReceipt").value.trim();

      const duplicateReceipt = fees.some(f =>
        safePayments(f).some(p =>
          String(p.receipt).toLowerCase() === receipt.toLowerCase()
        )
      );

      if (duplicateReceipt) {
        alert("That receipt number has already been used.");
        return;
      }

      if (!Array.isArray(account.payments)) {
        account.payments = [];
      }

      account.payments.push({
        id: uid(),
        amount,
        date: $("paymentDate").value,
        receipt,
        method: $("paymentMethod").value
      });

      persist("fees");
      renderFees();

      alert("Payment recorded.");
    });

    area.querySelectorAll("[data-fee-statement]").forEach(button => {
      button.addEventListener("click", () => {
        printFeeStatement(button.dataset.feeStatement);
      });
    });
  }

  function printFeeStatement(id) {
    const f = fees.find(account => String(account.id) === String(id));
    if (!f) return;

    const s = studentById(f.studentId);
    const payments = safePayments(f);

    const paid = payments.reduce(
      (sum, p) => sum + Number(p.amount || 0), 0
    );

    const content = `
      <h1>${esc(settings.schoolName || "School Fee Statement")}</h1>
      <h2>Student Fee Statement</h2>

      <p>Learner: ${esc(s?.name || "Unknown")}</p>
      <p>Admission: ${esc(s?.admission || "")}</p>
      <p>Class: ${esc(s?.studentClass || "")}</p>
      <p>Academic year: ${esc(f.year)} | ${esc(f.term)}</p>

      <hr>

      <p>Expected fees: ${money(f.expected)}</p>
      <p>Total paid: ${money(paid)}</p>

      <h3>Outstanding balance: ${money(accountBalance(f))}</h3>

      <h3>Payment History</h3>

      <table border="1" cellpadding="8" cellspacing="0" width="100%">
        <tr>
          <th>Date</th>
          <th>Receipt</th>
          <th>Method</th>
          <th>Amount</th>
        </tr>

        ${payments.map(p => `
          <tr>
            <td>${esc(p.date)}</td>
            <td>${esc(p.receipt)}</td>
            <td>${esc(p.method)}</td>
            <td>${money(p.amount)}</td>
          </tr>
        `).join("")}
      </table>
    `;

    printDocument(content);
  }

  // ---------------------------------------------------
  // 13. REPORTS
  // ---------------------------------------------------

  function renderReports() {
    const area = $("reportsContent");
    if (!area) return;

    area.innerHTML = `
      ${modulePanel("School Reports", `
        <p>
          Prepare printable summaries from records saved on this device.
        </p>

        <div class="quick-actions">
          <button id="printStudentReport">
            Print Student Register
          </button>

          <button id="printExamReport">
            Print Examination Report
          </button>

          <button id="printAttendanceReport">
            Print Attendance Summary
          </button>

          <button id="printFeesReport">
            Print Fees Summary
          </button>
        </div>
      `)}
    `;

    $("printStudentReport").addEventListener("click", () => {
      printDocument(`
        <h1>${esc(settings.schoolName || "Student Register")}</h1>
        <h2>Student Register</h2>

        ${table(
          ["Admission", "Name", "Level", "Class", "Gender"],
          students.map(s => `
            <tr>
              <td>${esc(s.admission)}</td>
              <td>${esc(s.name)}</td>
              <td>${esc(s.level || "Primary")}</td>
              <td>${esc(s.studentClass)}</td>
              <td>${esc(s.gender)}</td>
            </tr>
          `)
        )}
      `);
    });

    $("printExamReport").addEventListener("click", () => {
      printDocument(`
        <h1>${esc(settings.schoolName || "Examination Report")}</h1>

        ${table(
          ["Learner", "Subject", "Assessment", "Year", "Mark", "Rating"],
          exams.map(e => {
            const s = studentById(e.studentId);

            return `
              <tr>
                <td>${esc(s?.name || "")}</td>
                <td>${esc(e.subject)}</td>
                <td>${esc(e.assessment)}</td>
                <td>${esc(e.year || "")}</td>
                <td>${e.mark}/${e.maximum}</td>
                <td>${rating(e.percentage)}</td>
              </tr>
            `;
          })
        )}
      `);
    });

    $("printAttendanceReport").addEventListener("click", () => {
      printDocument(`
        <h1>${esc(settings.schoolName || "Attendance Report")}</h1>

        ${table(
          ["Date", "Class", "Present", "Absent", "Late"],
          attendance.map(a => {
            const entries = Array.isArray(a.entries) ? a.entries : [];

            return `
              <tr>
                <td>${esc(a.date)}</td>
                <td>${esc(a.className)}</td>
                <td>${entries.filter(e => e.status === "Present").length}</td>
                <td>${entries.filter(e => e.status === "Absent").length}</td>
                <td>${entries.filter(e => e.status === "Late").length}</td>
              </tr>
            `;
          })
        )}
      `);
    });

    $("printFeesReport").addEventListener("click", () => {
      printDocument(`
        <h1>${esc(settings.schoolName || "Fees Summary")}</h1>

        ${table(
          ["Learner", "Term", "Year", "Expected", "Paid", "Balance"],
          fees.map(f => {
            const s = studentById(f.studentId);

            const paid = safePayments(f).reduce(
              (sum, p) => sum + Number(p.amount || 0), 0
            );

            return `
              <tr>
                <td>${esc(s?.name || "")}</td>
                <td>${esc(f.term)}</td>
                <td>${esc(f.year)}</td>
                <td>${money(f.expected)}</td>
                <td>${money(paid)}</td>
                <td>${money(accountBalance(f))}</td>
              </tr>
            `;
          })
        )}
      `);
    });
  }

  // ---------------------------------------------------
  // 14. TEACHING RESOURCES
  // ---------------------------------------------------

  function renderResources() {
    const area = $("resourcesContent");
    if (!area) return;

    area.innerHTML = `
      ${modulePanel("Add Teaching Resource", `
        <form id="resourceForm" class="app-form">

          <div class="form-grid">
            <label>Resource Title
              <input id="resourceTitle" required>
            </label>

            <label>Subject
              <input id="resourceSubject" required>
            </label>

            <label>Class
              <input id="resourceClass" required>
            </label>

            <label>Resource Type
              <select id="resourceType">
                <option>Notes</option>
                <option>Worksheet</option>
                <option>Video link</option>
                <option>Book</option>
                <option>Lesson material</option>
                <option>Other</option>
              </select>
            </label>
          </div>

          <label>Description
            <textarea id="resourceDescription"></textarea>
          </label>

          <label>Resource Link (optional)
            <input id="resourceLink" type="url"
              placeholder="https://...">
          </label>

          <button class="primary-button">Save Resource</button>
        </form>
      `)}

      ${modulePanel("Saved Resources", table(
        ["Title", "Subject", "Class", "Type", "Link", "Action"],
        resources.map(r => `
          <tr>
            <td>${esc(r.title)}</td>
            <td>${esc(r.subject)}</td>
            <td>${esc(r.className)}</td>
            <td>${esc(r.type)}</td>
            <td>
              ${r.link
                ? `<a href="${esc(r.link)}" target="_blank" rel="noopener">Open</a>`
                : "—"}
            </td>
            <td>
              <button class="danger-button"
                data-delete-resource="${esc(r.id)}">Delete</button>
            </td>
          </tr>
        `)
      ))}
    `;

    $("resourceForm").addEventListener("submit", event => {
      event.preventDefault();

      const link = $("resourceLink").value.trim();

      if (link && !/^https?:\/\//i.test(link)) {
        alert("Enter a valid web link beginning with http:// or https://");
        return;
      }

      resources.push({
        id: uid(),
        title: $("resourceTitle").value.trim(),
        subject: $("resourceSubject").value.trim(),
        className: $("resourceClass").value.trim(),
        type: $("resourceType").value,
        description: $("resourceDescription").value.trim(),
        link
      });

      persist("resources");
      renderResources();

      alert("Teaching resource saved.");
    });

    area.querySelectorAll("[data-delete-resource]").forEach(button => {
      button.addEventListener("click", () => {
        if (!confirm("Delete this resource?")) return;

        resources = resources.filter(
          r => String(r.id) !== String(button.dataset.deleteResource)
        );

        persist("resources");
        renderResources();
      });
    });
  }

  // ---------------------------------------------------
  // 15. SETTINGS AND BACKUP
  // ---------------------------------------------------

  function renderSettings() {
    const area = $("settingsContent");
    if (!area) return;

    const bands = settings.grading || {
      EE: 80,
      ME: 65,
      AE: 50
    };

    area.innerHTML = `
      ${modulePanel("School and Teacher Profile", `
        <form id="settingsForm" class="app-form">

          <div class="form-grid">
            <label>School Name
              <input id="schoolName"
                value="${esc(settings.schoolName)}">
            </label>

            <label>Teacher Name
              <input id="teacherName"
                value="${esc(settings.teacherName)}">
            </label>

            <label>School Level
              <select id="schoolLevel">
                <option ${settings.schoolLevel === "Both" ? "selected" : ""}>
                  Both
                </option>
                <option ${settings.schoolLevel === "Primary" ? "selected" : ""}>
                  Primary
                </option>
                <option ${settings.schoolLevel === "Secondary" ? "selected" : ""}>
                  Secondary
                </option>
              </select>
            </label>
          </div>

          <h3>Performance Rating Boundaries</h3>

          <p>
            Set the minimum percentage for each rating.
            These are initial suggested values; confirm them against
            your school's assessment policy.
          </p>

          <div class="form-grid">
            <label>EE minimum percentage
              <input id="gradeEE" type="number"
                min="0" max="100" value="${Number(bands.EE)}">
            </label>

            <label>ME minimum percentage
              <input id="gradeME" type="number"
                min="0" max="100" value="${Number(bands.ME)}">
            </label>

            <label>AE minimum percentage
              <input id="gradeAE" type="number"
                min="0" max="100" value="${Number(bands.AE)}">
            </label>
          </div>

          <button class="primary-button">Save Settings</button>
        </form>
      `)}

      ${modulePanel("Data Backup and Restore", `
        <p>
          Export a backup file to keep a separate copy of your records.
        </p>

        <button class="primary-button" id="exportBackup">
          Download Backup
        </button>

        <hr>

        <p>
          Restore records from a previously exported MWALIMU backup file.
          Restoring replaces the records currently stored on this device.
        </p>

        <input type="file" id="importBackup"
          accept=".json,application/json">

        <button class="secondary-button" id="restoreBackup">
          Restore Backup
        </button>
      `)}
    `;

    $("settingsForm").addEventListener("submit", event => {
      event.preventDefault();

      const EE = Number($("gradeEE").value);
      const ME = Number($("gradeME").value);
      const AE = Number($("gradeAE").value);

      if (!(EE > ME && ME > AE && AE >= 0 && EE <= 100)) {
        alert(
          "Please set valid ranges: EE must be higher than ME, and ME higher than AE."
        );
        return;
      }

      settings.schoolName = $("schoolName").value.trim();
      settings.teacherName = $("teacherName").value.trim();
      settings.schoolLevel = $("schoolLevel").value;
      settings.grading = { EE, ME, AE };

      saveSettings();
      updateDashboard();

      alert("Settings saved.");
    });

    $("exportBackup").addEventListener("click", exportBackup);
    $("restoreBackup").addEventListener("click", restoreBackup);
  }

  function exportBackup() {
    const backup = {
      application: "MWALIMU OFFLINE",
      version: 2,
      exportedAt: new Date().toISOString(),
      students,
      attendance,
      lessons,
      schemes,
      exams,
      fees,
      resources,
      settings
    };

    const blob = new Blob(
      [JSON.stringify(backup, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `mwalimu-backup-${today()}.json`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }

  function restoreBackup() {
    const file = $("importBackup").files[0];

    if (!file) {
      alert("Choose a backup file first.");
      return;
    }

    if (!confirm(
      "Restoring will replace the records currently on this device. Continue?"
    )) {
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const backup = JSON.parse(reader.result);

        if (
          backup.application !== "MWALIMU OFFLINE" ||
          !Array.isArray(backup.students)
        ) {
          throw new Error("Invalid backup file.");
        }

        students = backup.students;
        attendance = Array.isArray(backup.attendance) ? backup.attendance : [];
        lessons = Array.isArray(backup.lessons) ? backup.lessons : [];
        schemes = Array.isArray(backup.schemes) ? backup.schemes : [];
        exams = Array.isArray(backup.exams) ? backup.exams : [];
        fees = Array.isArray(backup.fees) ? backup.fees : [];
        resources = Array.isArray(backup.resources) ? backup.resources : [];

        settings = backup.settings || settings;

        save(KEYS.students, students);
        save(KEYS.attendance, attendance);
        save(KEYS.lessons, lessons);
        save(KEYS.schemes, schemes);
        save(KEYS.exams, exams);
        save(KEYS.fees, fees);
        save(KEYS.resources, resources);
        saveSettings();

        updateDashboard();

        alert("Backup restored successfully.");
        showPage("dashboard");

      } catch (error) {
        alert("The selected file is not a valid MWALIMU backup.");
        console.error(error);
      }
    };

    reader.readAsText(file);
  }

  // ---------------------------------------------------
  // 16. PRINT HELPER
  // ---------------------------------------------------

  function printDocument(content) {
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Please allow pop-ups to print reports.");
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>MWALIMU OFFLINE Report</title>
        <meta charset="UTF-8">

        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 25px;
            color: #222;
          }

          h1, h2, h3 {
            margin-bottom: 14px;
          }

          p {
            margin: 8px 0;
          }

          table {
            border-collapse: collapse;
            width: 100%;
            margin-top: 15px;
          }

          th, td {
            border: 1px solid #ccc;
            padding: 8px;
            text-align: left;
          }

          th {
            background: #eaf3fb;
          }

          @media print {
            button {
              display: none;
            }
          }
        </style>
      </head>

      <body>
        ${content}

        <p>Generated by MWALIMU OFFLINE</p>

        <script>
          window.onload = () => window.print();
        <\/script>
      </body>
      </html>
    `);

    printWindow.document.close();
  }

  // ---------------------------------------------------
  // 17. ADDITIONAL STYLING
  // ---------------------------------------------------

  const style = document.createElement("style");

  style.textContent = `
    .module-panel {
      margin-top: 20px;
      margin-bottom: 20px;
    }

    .app-form {
      display: grid;
      gap: 15px;
    }

    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 15px;
    }

    .app-form label {
      display: block;
      font-size: 13px;
      font-weight: bold;
      color: #25364a;
    }

    .app-form input,
    .app-form select,
    .app-form textarea,
    #studentSearch {
      width: 100%;
      padding: 11px;
      margin-top: 6px;
      border: 1px solid #cbd5e1;
      border-radius: 7px;
      font: inherit;
      background: white;
    }

    .app-form textarea {
      min-height: 75px;
      resize: vertical;
    }

    .primary-button,
    .secondary-button,
    .danger-button {
      border: 0;
      padding: 10px 14px;
      border-radius: 7px;
      cursor: pointer;
      margin: 3px;
      font-weight: bold;
    }

    .primary-button {
      background: #1769aa;
      color: white;
    }

    .secondary-button {
      background: #eaf3fb;
      color: #123b65;
    }

    .danger-button {
      background: #fee2e2;
      color: #991b1b;
    }

    .table-wrap {
      overflow-x: auto;
      width: 100%;
    }

    .data-table {
      width: 100%;
      min-width: 650px;
      border-collapse: collapse;
      font-size: 13px;
    }

    .data-table th,
    .data-table td {
      padding: 11px;
      border-bottom: 1px solid #e2e8f0;
      text-align: left;
    }

    .data-table th {
      background: #eaf3fb;
      color: #123b65;
    }

    .empty-message {
      color: #718096;
      padding: 15px 0;
    }

    .stat-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 15px;
    }

    @media(max-width: 600px) {
      .form-grid {
        grid-template-columns: 1fr;
      }

      .data-table {
        font-size: 12px;
      }
    }
  `;

  document.head.appendChild(style);

  // ---------------------------------------------------
  // 18. INITIALISE APPLICATION
  // ---------------------------------------------------

  // Preserve existing student records and their original storage key.
  save(KEYS.students, students);

  updateDashboard();
  renderStudents();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./service-worker.js")
      .then(() => {
        console.log("MWALIMU OFFLINE service worker registered.");
      })
      .catch(error => {
        console.error("Service worker error:", error);
      });
  }

  console.log("MWALIMU OFFLINE V2 loaded successfully.");

});// Register MWALIMU OFFLINE service worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker
      .register("./service-worker.js")
      .then(function () {
        console.log("MWALIMU OFFLINE is ready for offline use.");
      })
      .catch(function (error) {
        console.error("Service worker registration failed:", error);
      });
  });
}
