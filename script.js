// ==========================================
// 1. グローバル変数 & 初期化
// ==========================================
let currentYear, currentMonth;
// メモ編集用の一時変数
let currentMemoTarget = null; // { type: 'todo'|'event', index: number, dateKey: string }

document.addEventListener("DOMContentLoaded", function() {
    loadTimetableData();
    loadTodoData();

    const now = new Date();
    currentYear = now.getFullYear();
    currentMonth = now.getMonth();
    generateCalendar(currentYear, currentMonth);
});

// ==========================================
// 2. タブ切り替え
// ==========================================
function showTab(tabName) {
    document.getElementById("dashboard-view").style.display = "none";
    document.getElementById("calendar-view").style.display = "none";
    
    const buttons = document.querySelectorAll(".tab-btn");
    buttons.forEach(btn => btn.classList.remove("active"));

    if (tabName === "dashboard") {
        document.getElementById("dashboard-view").style.display = "block";
        buttons[0].classList.add("active");
    } else {
        document.getElementById("calendar-view").style.display = "block";
        buttons[1].classList.add("active");
        generateCalendar(currentYear, currentMonth); // 再描画
    }
}

// ==========================================
// 3. 時間割機能
// ==========================================
function addSubject() {
    const name = document.getElementById("subject-input").value;
    const room = document.getElementById("room-input").value;
    const teacher = document.getElementById("teacher-input").value;
    const day = document.getElementById("day-select").value;
    const period = document.getElementById("period-select").value;

    if (!name) { alert("授業名を入力してください"); return; }

    const id = `${day}-${period}`;
    const dataObj = { name, room, teacher };

    let storedData = JSON.parse(localStorage.getItem("myTimetableData")) || {};
    storedData[id] = dataObj;
    localStorage.setItem("myTimetableData", JSON.stringify(storedData));

    renderTimetableCell(id, dataObj);
    
    // 入力クリア
    document.getElementById("subject-input").value = "";
    document.getElementById("room-input").value = "";
    document.getElementById("teacher-input").value = "";
}

function loadTimetableData() {
    let storedData = JSON.parse(localStorage.getItem("myTimetableData")) || {};
    for (let id in storedData) {
        renderTimetableCell(id, storedData[id]);
    }
    
    // 削除機能(ダブルクリック)
    const table = document.getElementById("timetable");
    table.addEventListener("dblclick", function(e) {
        let target = e.target;
        while(target.tagName !== "TD" && target !== document.body) { target = target.parentElement; }
        if(target.tagName === "TD" && target.id && target.innerHTML !== "") {
            if(confirm("この授業を削除しますか？")) {
                let storedData = JSON.parse(localStorage.getItem("myTimetableData")) || {};
                delete storedData[target.id];
                localStorage.setItem("myTimetableData", JSON.stringify(storedData));
                target.innerHTML = "";
            }
        }
    });
}

function renderTimetableCell(id, dataObj) {
    const cell = document.getElementById(id);
    if (!cell) return;
    const name = dataObj.name || "";
    const room = dataObj.room ? `教室:${dataObj.room}` : "";
    const teacher = dataObj.teacher ? `教員:${dataObj.teacher}` : "";
    cell.innerHTML = `
        <span class="subject-name">${name}</span>
        <span class="subject-info">${room}</span>
        <span class="subject-info">${teacher}</span>
    `;
}

// ==========================================
// 4. ToDo機能 (自動ソート & メモ)
// ==========================================
function loadTodoData() {
    let todoList = JSON.parse(localStorage.getItem("myTodoData")) || [];
    todoList = cleanupOldTodos(todoList);
    saveAndRenderTodo(todoList);
}

function cleanupOldTodos(list) {
    const today = new Date();
    return list.filter(item => {
        if (!item.completed) return true;
        const diffDays = (today - new Date(item.completedAt)) / (1000 * 60 * 60 * 24);
        return diffDays < 7; // 完了後7日で削除
    });
}

function addTodo() {
    const input = document.getElementById("todo-input");
    const dateInput = document.getElementById("todo-deadline");
    const text = input.value;
    if (text === "") return;

    let todoList = JSON.parse(localStorage.getItem("myTodoData")) || [];
    todoList.push({
        text: text,
        deadline: dateInput.value,
        completed: false,
        completedAt: null,
        memo: "" 
    });
    
    saveAndRenderTodo(todoList);
    input.value = "";
    dateInput.value = "";
}

function toggleTodo(index) {
    let todoList = JSON.parse(localStorage.getItem("myTodoData")) || [];
    if (todoList[index].completed) {
        todoList[index].completed = false;
        todoList[index].completedAt = null;
    } else {
        todoList[index].completed = true;
        todoList[index].completedAt = new Date().toISOString();
    }
    saveAndRenderTodo(todoList);
}

function deleteTodo(index) {
    let todoList = JSON.parse(localStorage.getItem("myTodoData")) || [];
    todoList.splice(index, 1);
    saveAndRenderTodo(todoList);
}

function openTodoMemo(index) {
    let todoList = JSON.parse(localStorage.getItem("myTodoData")) || [];
    const item = todoList[index];
    
    currentMemoTarget = { type: 'todo', index: index };
    document.getElementById("memo-title-label").textContent = "ToDoメモ: " + item.text;
    document.getElementById("memo-textarea").value = item.memo || "";
    document.getElementById("memo-modal").style.display = "block";
}

function saveAndRenderTodo(list) {
    // 未完了が先、完了(completed=true)は後
    list.sort((a, b) => {
        if (a.completed === b.completed) return 0;
        return a.completed ? 1 : -1;
    });

    localStorage.setItem("myTodoData", JSON.stringify(list));

    const ul = document.getElementById("todo-list");
    ul.innerHTML = "";
    const today = new Date().toISOString().split("T")[0];

    list.forEach((item, index) => {
        const li = document.createElement("li");
        if (item.completed) li.classList.add("done");

        let urgentClass = (!item.completed && item.deadline && item.deadline <= today) ? "urgent" : "";
        const memoIcon = item.memo ? '<span class="memo-icon">📝</span>' : '';

        li.innerHTML = `
            <div class="todo-content ${urgentClass}" onclick="openTodoMemo(${index})">
                <div style="display:flex; align-items:center;">
                    <input type="checkbox" ${item.completed ? "checked" : ""} 
                        onclick="event.stopPropagation(); toggleTodo(${index})">
                    <span style="margin-left:8px;">${item.text} ${memoIcon}</span>
                </div>
                ${item.deadline ? `<span class="todo-date">期限: ${item.deadline}</span>` : ""}
            </div>
            <button class="delete-btn" onclick="event.stopPropagation(); deleteTodo(${index})">削除</button>
        `;
        ul.appendChild(li);
    });
}

// ==========================================
// 5. カレンダー機能
// ==========================================
let selectedDateKeyForDetail = "";

function generateCalendar(year, month) {
    const grid = document.getElementById("calendar-grid");
    document.getElementById("calendar-title").textContent = `${year}年 ${month + 1}月`;
    grid.innerHTML = "";

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDay = firstDay.getDay();
    const daysInMonth = lastDay.getDate();

    // 空白セル
    for(let i=0; i<startDay; i++) {
        const blank = document.createElement("div");
        blank.className = "calendar-day";
        blank.style.backgroundColor = "#eee";
        grid.appendChild(blank);
    }

    const events = JSON.parse(localStorage.getItem("myCalendarEvents")) || {};
    const todos = JSON.parse(localStorage.getItem("myTodoData")) || [];

    for(let d=1; d<=daysInMonth; d++) {
        const dateKey = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
        const cell = document.createElement("div");
        cell.className = "calendar-day";
        if(new Date().toDateString() === new Date(year, month, d).toDateString()) cell.classList.add("today");

        let html = `<span style="font-weight:bold; font-size:0.8rem;">${d}</span>`;

        let dayEvents = events[dateKey] || [];
        dayEvents.forEach(evt => {
            let titleShow = evt.title;
            if(titleShow.length > 5) titleShow = titleShow.substring(0, 5) + "...";
            html += `<span class="calendar-event">${titleShow}</span>`;
        });

        const dayTodos = todos.filter(t => t.deadline === dateKey && !t.completed);
        dayTodos.forEach(t => {
            let titleShow = t.text;
            if(titleShow.length > 5) titleShow = titleShow.substring(0, 5) + "...";
            html += `<span class="calendar-todo">✅${titleShow}</span>`;
        });

        cell.innerHTML = html;
        cell.onclick = () => openDayDetailModal(dateKey);
        grid.appendChild(cell);
    }
}

function changeMonth(diff) {
    currentMonth += diff;
    if(currentMonth > 11) { currentMonth=0; currentYear++; }
    else if(currentMonth < 0) { currentMonth=11; currentYear--; }
    generateCalendar(currentYear, currentMonth);
}

// ==========================================
// 6. 詳細モーダル & 予定管理
// ==========================================

// 詳細モーダルを開く
function openDayDetailModal(dateKey) {
    selectedDateKeyForDetail = dateKey;
    document.getElementById("detail-date-label").textContent = dateKey;
    const listDiv = document.getElementById("day-detail-list");
    listDiv.innerHTML = "";

    const events = JSON.parse(localStorage.getItem("myCalendarEvents")) || {};
    const todos = JSON.parse(localStorage.getItem("myTodoData")) || [];

    // 1. カレンダーのイベント表示
    const dayEvents = events[dateKey] || [];
    dayEvents.forEach((evt, index) => {
        const div = document.createElement("div");
        div.className = "detail-item";
        div.style.borderLeft = "4px solid #0277bd";
        
        const memoIcon = evt.memo ? " 📝" : "";
        const timeStr = evt.isAllDay ? "終日" : evt.time;
        
        div.innerHTML = `<div><small>${timeStr}</small> <b>${evt.title}</b>${memoIcon}</div>`;
        
        div.onclick = () => openEventMemo(dateKey, index);
        
        const delBtn = document.createElement("button");
        delBtn.textContent = "削除";
        delBtn.style.fontSize = "0.7rem";
        delBtn.style.marginLeft = "auto";
        delBtn.onclick = (e) => {
            e.stopPropagation(); 
            if(confirm("削除しますか？")) deleteEvent(dateKey, index);
        };
        
        div.style.display = "flex";
        div.style.justifyContent = "space-between";
        div.style.alignItems = "center";
        div.appendChild(delBtn);

        listDiv.appendChild(div);
    });

    // 2. その日のToDo表示
    const dayTodos = todos.filter(t => t.deadline === dateKey);
    dayTodos.forEach((t) => {
        const originalIndex = todos.indexOf(t);

        const div = document.createElement("div");
        div.className = "detail-item";
        div.style.borderLeft = "4px solid #ef6c00";
        if(t.completed) {
             div.style.opacity = "0.6";
             div.style.textDecoration = "line-through";
        }

        const memoIcon = t.memo ? " 📝" : "";
        div.innerHTML = `<div>✅ ${t.text}${memoIcon}</div>`;
        
        div.onclick = () => {
            closeDayDetailModal(); 
            openTodoMemo(originalIndex); 
        };

        listDiv.appendChild(div);
    });

    if(dayEvents.length === 0 && dayTodos.length === 0) {
        listDiv.innerHTML = "<p>予定はありません</p>";
    }

    // 入力欄リセット
    document.getElementById("event-title-input").value = "";
    document.getElementById("event-allday-check").checked = false;
    document.getElementById("event-start-time").value = "";
    document.getElementById("event-end-time").value = "";
    
    toggleTimeInput(); // 入力欄の有効/無効をリセット

    document.getElementById("day-detail-modal").style.display = "block";
}

function closeDayDetailModal() {
    document.getElementById("day-detail-modal").style.display = "none";
}

// 予定を保存
function saveEventFromModal() {
    const title = document.getElementById("event-title-input").value;
    const isAllDay = document.getElementById("event-allday-check").checked;
    const startTime = document.getElementById("event-start-time").value;
    const endTime = document.getElementById("event-end-time").value;

    if(!title) {
        alert("タイトルを入力してください");
        return;
    }

    let timeStr = "";
    if (isAllDay) {
        timeStr = ""; 
    } else {
        if (!startTime) {
            alert("開始時間を入力してください");
            return;
        }
        timeStr = endTime ? `${startTime}〜${endTime}` : startTime;
    }

    let events = JSON.parse(localStorage.getItem("myCalendarEvents")) || {};
    if(!events[selectedDateKeyForDetail]) events[selectedDateKeyForDetail] = [];

    events[selectedDateKeyForDetail].push({
        title: title,
        time: timeStr,
        isAllDay: isAllDay,
        memo: "" 
    });

    localStorage.setItem("myCalendarEvents", JSON.stringify(events));
    
    generateCalendar(currentYear, currentMonth);
    openDayDetailModal(selectedDateKeyForDetail); 
}

// 予定を削除
function deleteEvent(dateKey, index) {
    let events = JSON.parse(localStorage.getItem("myCalendarEvents")) || {};
    events[dateKey].splice(index, 1);
    if(events[dateKey].length === 0) delete events[dateKey];
    
    localStorage.setItem("myCalendarEvents", JSON.stringify(events));
    generateCalendar(currentYear, currentMonth);
    openDayDetailModal(dateKey);
}

// 時間入力の切り替え
function toggleTimeInput() {
    const chk = document.getElementById("event-allday-check");
    const isChecked = chk.checked;
    
    const startInput = document.getElementById("event-start-time");
    const endInput = document.getElementById("event-end-time");

    startInput.disabled = isChecked;
    endInput.disabled = isChecked;

    if(isChecked) {
        startInput.value = "";
        endInput.value = "";
    }
}

// ==========================================
// 7. メモ保存機能 (共通モーダル)
// ==========================================

function openEventMemo(dateKey, index) {
    let events = JSON.parse(localStorage.getItem("myCalendarEvents")) || {};
    const evt = events[dateKey][index];

    currentMemoTarget = { type: 'event', dateKey: dateKey, index: index };
    
    document.getElementById("day-detail-modal").style.display = "none";

    document.getElementById("memo-title-label").textContent = "予定メモ: " + evt.title;
    document.getElementById("memo-textarea").value = evt.memo || "";
    document.getElementById("memo-modal").style.display = "block";
}

function closeMemoModal() {
    document.getElementById("memo-modal").style.display = "none";
    
    // イベントからの呼び出しだった場合、詳細モーダルを再表示
    if(currentMemoTarget && currentMemoTarget.type === 'event') {
        document.getElementById("day-detail-modal").style.display = "block";
    }
}

function saveMemo() {
    const text = document.getElementById("memo-textarea").value;
    
    if (currentMemoTarget.type === 'todo') {
        let todoList = JSON.parse(localStorage.getItem("myTodoData")) || [];
        todoList[currentMemoTarget.index].memo = text;
        saveAndRenderTodo(todoList);

    } else if (currentMemoTarget.type === 'event') {
        let events = JSON.parse(localStorage.getItem("myCalendarEvents")) || {};
        events[currentMemoTarget.dateKey][currentMemoTarget.index].memo = text;
        localStorage.setItem("myCalendarEvents", JSON.stringify(events));
        
        generateCalendar(currentYear, currentMonth); 
        openDayDetailModal(currentMemoTarget.dateKey); 
    }

    closeMemoModal();
}