
// =======================================
// MWALIMU OFFLINE - STUDENT MANAGEMENT V1
// =======================================

document.addEventListener("DOMContentLoaded", function () {

  const STORAGE_KEY = "mwalimu_students";

  let students = [];

  try {
    students = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(students)) students = [];
  } catch (error) {
    students = [];
  }

  let editingId = null;

  // TODAY'S DATE
  const todayDate = document.getElementById("todayDate");

  if (todayDate) {
    todayDate.textContent = new Date().toLocaleDateString("en-KE", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  }

  // CONNECTION STATUS
  function updateConnectionStatus() {
    const status = document.getElementById("connectionStatus");
    if (!status) return;

    status.textContent = navigator.onLine ? "Online" : "Offline mode";
    status.style.color = navigator.onLine ? "#15966b" : "#d97706";
  }

  updateConnectionStatus();
  window.addEventListener("online", updateConnectionStatus);
  window.addEventListener("offline", updateConnectionStatus);

  // SAFE TEXT DISPLAY
  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  // DASHBOARD TOTALS
  function updateDashboard() {
    const studentCount = document.getElementById("studentCount");
    const lessonCount = document.getElementById("lessonCount");
    const schemeCount = document.getElementById("schemeCount");
    const examCount = document.getElementById("examCount");

    if (studentCount) studentCount.textContent = students.length;

    const countRecords = key => {
      try {
        const records = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(records) ? records.length : 0;
      } catch {
        return 0;
      }
    };

    if (lessonCount) lessonCount.textContent = countRecords("mwalimu_lessons");
    if (schemeCount) schemeCount.textContent = countRecords("mwalimu_schemes");
    if (examCount) examCount.textContent = countRecords("mwalimu_exams");
  }

  // NAVIGATION
  function showPage(pageId) {
    document.querySelectorAll(".page").forEach(page => {
      page.classList.remove("active");
    });

    const page = document.getElementById(pageId);
    if (page) page.classList.add("active");

    document.querySelectorAll(".nav-link").forEach(button => {
      button.classList.toggle("active", button.dataset.page === pageId);
    });

    if (pageId === "students") renderStudents();
  }

  document.querySelectorAll(".nav-link").forEach(button => {
    button.addEventListener("click", function () {
      showPage(this.dataset.page);
    });
  });

  document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", function () {
      showPage(this.dataset.go);
    });
  });

  // STUDENT MANAGEMENT INTERFACE
  const studentsContent = document.getElementById("studentsContent");

  if (!studentsContent) {
    console.error("Student content area is missing from index.html.");
    return;
  }

  studentsContent.innerHTML = `
    <div class="panel" style="margin-bottom:20px;">
      <h3 id="studentFormTitle">Register New Student</h3>

      <form id="studentForm">
        <div class="student-form-grid">

          <div>
            <label for="admissionNumber">Admission Number</label>
            <input id="admissionNumber" required placeholder="e.g. ADM001">
          </div>

          <div>
            <label for="studentName">Student Full Name</label>
            <input id="studentName" required placeholder="Enter full name">
          </div>

          <div>
            <label for="studentClass">Class</label>
            <input id="studentClass" required placeholder="e.g. Grade 7">
          </div>

          <div>
            <label for="studentGender">Gender</label>
            <select id="studentGender" required>
              <option value="">Select gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>

        </div>

        <div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap;">
          <button type="submit" class="primary-button" id="saveStudentButton">
            Save Student
          </button>

          <button type="button" id="cancelEditButton"
            class="secondary-button" hidden>
            Cancel Edit
          </button>
        </div>
      </form>
    </div>

    <div class="panel">
      <h3>Registered Students</h3>

      <input id="studentSearch"
        placeholder="Search by name, admission number or class..."
        style="width:100%;margin-bottom:18px;">

      <div id="studentTableArea"></div>
    </div>
  `;

  // STUDENT TABLE
  function renderStudents(searchTerm = "") {
    const tableArea = document.getElementById("studentTableArea");
    if (!tableArea) return;

    const search = searchTerm.toLowerCase();

    const filteredStudents = students.filter(student =>
      String(student.name || "").toLowerCase().includes(search) ||
      String(student.admission || "").toLowerCase().includes(search) ||
      String(student.studentClass || "").toLowerCase().includes(search)
    );

    if (filteredStudents.length === 0) {
      tableArea.innerHTML = "<p>No students found. Register a student to begin.</p>";
      return;
    }

    tableArea.innerHTML = `
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;min-width:600px;">
          <thead>
            <tr style="background:#eaf3fb;text-align:left;">
              <th style="padding:12px;">Admission No.</th>
              <th style="padding:12px;">Student Name</th>
              <th style="padding:12px;">Class</th>
              <th style="padding:12px;">Gender</th>
              <th style="padding:12px;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${filteredStudents.map(student => `
              <tr style="border-bottom:1px solid #e2e8f0;">
                <td style="padding:12px;">${escapeHTML(student.admission)}</td>
                <td style="padding:12px;">${escapeHTML(student.name)}</td>
                <td style="padding:12px;">${escapeHTML(student.studentClass)}</td>
                <td style="padding:12px;">${escapeHTML(student.gender)}</td>
                <td style="padding:12px;">
                  <button class="edit-student secondary-button"
                    data-id="${escapeHTML(student.id)}">Edit</button>
                  <button class="delete-student danger-button"
                    data-id="${escapeHTML(student.id)}">Delete</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  // SAVE STUDENT
  function saveStudents() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
    } catch (error) {
      alert("Unable to save records. Check available device storage.");
    }

    updateDashboard();
    renderStudents(document.getElementById("studentSearch").value);
  }

  // RESET FORM
  function resetStudentForm() {
    editingId = null;
    document.getElementById("studentForm").reset();
    document.getElementById("studentFormTitle").textContent = "Register New Student";
    document.getElementById("saveStudentButton").textContent = "Save Student";
    document.getElementById("cancelEditButton").hidden = true;
  }

  // REGISTER OR UPDATE
  studentsContent.addEventListener("submit", function (event) {
    if (event.target.id !== "studentForm") return;

    event.preventDefault();

    const admission = document.getElementById("admissionNumber").value.trim();
    const name = document.getElementById("studentName").value.trim();
    const studentClass = document.getElementById("studentClass").value.trim();
    const gender = document.getElementById("studentGender").value;

    const duplicate = students.find(student =>
      String(student.admission).toLowerCase() === admission.toLowerCase() &&
      student.id !== editingId
    );

    if (duplicate) {
      alert("This admission number is already registered.");
      return;
    }

    if (editingId !== null) {
      const student = students.find(item => item.id === editingId);

      if (student) {
        student.admission = admission;
        student.name = name;
        student.studentClass = studentClass;
        student.gender = gender;
      }
    } else {
      students.push({
        id: Date.now().toString(),
        admission,
        name,
        studentClass,
        gender,
        createdAt: new Date().toISOString()
      });
    }

    saveStudents();
    resetStudentForm();
    alert("Student record saved successfully.");
  });

  // EDIT AND DELETE
  studentsContent.addEventListener("click", function (event) {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const editButton = target.closest(".edit-student");
    const deleteButton = target.closest(".delete-student");

    if (editButton) {
      const student = students.find(item => item.id === editButton.dataset.id);
      if (!student) return;

      editingId = student.id;

      document.getElementById("admissionNumber").value = student.admission;
      document.getElementById("studentName").value = student.name;
      document.getElementById("studentClass").value = student.studentClass;
      document.getElementById("studentGender").value = student.gender;

      document.getElementById("studentFormTitle").textContent = "Edit Student";
      document.getElementById("saveStudentButton").textContent = "Update Student";
      document.getElementById("cancelEditButton").hidden = false;
    }

    if (deleteButton) {
      const student = students.find(item => item.id === deleteButton.dataset.id);
      if (!student) return;

      if (confirm("Delete this student record?")) {
        students = students.filter(item => item.id !== student.id);
        saveStudents();
        resetStudentForm();
      }
    }
  });

  // SEARCH
  studentsContent.addEventListener("input", function (event) {
    if (event.target.id === "studentSearch") {
      renderStudents(event.target.value);
    }
  });

  document.getElementById("cancelEditButton")
    .addEventListener("click", resetStudentForm);

  // OTHER MODULES - TEMPORARY PLACEHOLDERS
  const placeholders = {
    attendanceContent: ["Attendance", "Attendance module is coming next."],
    lessonsContent: ["Lesson Plans", "Lesson planning module is coming next."],
    schemesContent: ["Schemes of Work", "Schemes of work module is coming next."],
    examsContent: ["Exams and Marks", "Assessment module is coming next."],
    reportsContent: ["Reports", "Reports module is coming next."],
    resourcesContent: ["Teaching Resources", "Teaching resources module is coming next."],
    settingsContent: ["Settings", "Application settings module is coming next."]
  };

  Object.entries(placeholders).forEach(([id, content]) => {
    const element = document.getElementById(id);
    if (element) {
      element.innerHTML =
        `<div class="panel"><h3>${content[0]}</h3><p>${content[1]}</p></div>`;
    }
  });

  // STUDENT FORM STYLING
  const extraStyle = document.createElement("style");

  extraStyle.textContent = `
    .student-form-grid {
      display:grid;
      grid-template-columns:repeat(2,minmax(0,1fr));
      gap:16px;
    }

    .student-form-grid label {
      display:block;
      font-size:13px;
      font-weight:bold;
      margin-bottom:7px;
    }

    .student-form-grid input,
    .student-form-grid select,
    #studentSearch {
      padding:12px;
      border:1px solid #cbd5e1;
      border-radius:7px;
      font-size:14px;
      width:100%;
    }

    .primary-button,
    .secondary-button,
    .danger-button {
      border:0;
      padding:9px 13px;
      border-radius:6px;
      cursor:pointer;
      margin:2px;
    }

    .primary-button {
      background:#1769aa;
      color:white;
    }

    .secondary-button {
      background:#eaf3fb;
      color:#123b65;
    }

    .danger-button {
      background:#fee2e2;
      color:#991b1b;
    }

    @media(max-width:600px) {
      .student-form-grid {
        grid-template-columns:1fr;
      }
    }
  `;

  document.head.appendChild(extraStyle);

  // FIRST DISPLAY
  updateDashboard();
  renderStudents();

  // OFFLINE SERVICE WORKER
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./service-worker.js")
      .then(() => console.log("MWALIMU OFFLINE service worker registered."))
      .catch(error => console.error("Service worker error:", error));
  }

  console.log("MWALIMU OFFLINE Student Management V1 loaded.");

});
