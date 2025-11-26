// Variável global para armazenar as tarefas
let tasks = JSON.parse(localStorage.getItem('routineTasks')) || [];

// Elementos DOM
const timeline = document.getElementById('timeline');
const addTaskBtn = document.getElementById('addTaskBtn');
const addTaskFormContainer = document.getElementById('addTaskFormContainer');
const taskForm = document.getElementById('taskForm');
const cancelTaskBtn = document.getElementById('cancelTaskBtn');
const taskImageFile = document.getElementById('taskImageFile');

// Sons para transição
const chimeSound = new Audio('chime.mp3'); // É necessário ter o arquivo chime.mp3
const simpleCheckSound = new Audio('check.mp3'); // É necessário ter o arquivo check.mp3

/**
 * Funções de Utilidade
 */

// Salva as tarefas no LocalStorage
function saveTasks() {
    localStorage.setItem('routineTasks', JSON.stringify(tasks));
}

// Ordena as tarefas por horário
function sortTasks(tasksArray) {
    return tasksArray.sort((a, b) => {
        if (a.time < b.time) return -1;
        if (a.time > b.time) return 1;
        return 0;
    });
}

// Verifica se a tarefa deve ser exibida hoje
function isTaskForToday(repeatSetting) {
    const today = new Date().getDay(); // 0 = Domingo, 1 = Segunda, ..., 6 = Sábado

    switch (repeatSetting) {
        case 'daily':
            return true;
        case 'weekdays':
            return today >= 1 && today <= 5; // Segunda a Sexta
        case 'weekend':
            return today === 0 || today === 6; // Sábado ou Domingo
        case 'none':
        default:
            // Para 'none', podemos adicionar lógica mais complexa para verificar a data de criação
            // Mas, para simplicidade, se for 'none', é sempre visível no dia da criação/hoje
            return true; 
    }
}

/**
 * Renderização da Agenda
 */
function renderTimeline() {
    timeline.innerHTML = ''; // Limpa a agenda atual

    const todayTasks = tasks.filter(task => isTaskForToday(task.repeat));
    const sortedTasks = sortTasks(todayTasks);

    if (sortedTasks.length === 0) {
        timeline.innerHTML = '<p style="text-align: center; color: #888;">Nenhuma tarefa agendada para hoje. Adicione uma rotina!</p>';
        return;
    }

    sortedTasks.forEach(task => {
        // Cria o elemento da tarefa (Task Card)
        const taskCard = document.createElement('div');
        taskCard.className = `task-card ${task.completed ? 'task-completed' : ''}`;
        taskCard.dataset.id = task.id;

        // Visual (Ícone/Imagem/Cor)
        let visualContent = '';
        if (task.image) {
            visualContent = `<img src="${task.image}" alt="${task.name}">`;
        } else if (task.visual.startsWith('icon-')) {
            const iconClass = task.visual.replace('icon-', 'fa-');
            visualContent = `<i class="fas ${iconClass}"></i>`;
        } else {
            // A cor já é aplicada via classe CSS (color-blue, color-yellow)
        }

        // Checklist (Exemplo Simples: Nome da tarefa como o item único a ser marcado)
        const checklistHtml = `
            <div class="checklist-container">
                <div class="checklist-item" data-task-id="${task.id}">
                    <div class="checklist-box ${task.completed ? 'checked' : ''}">
                        ${task.completed ? '<i class="fas fa-check"></i>' : ''}
                    </div>
                    <span>Marcar como Concluída</span>
                </div>
            </div>
        `;

        taskCard.innerHTML = `
            <div class="task-time">${task.time}</div>
            <div class="task-details">
                <div class="task-visual ${task.visual}">${visualContent}</div>
                <div>
                    <div class="task-name">${task.name}</div>
                    ${checklistHtml}
                </div>
            </div>
            <button onclick="deleteTask('${task.id}')" style="margin-left: auto; background: none; border: none; color: #E74C3C; cursor: pointer; font-size: 1.2em;">❌</button>
        `;

        timeline.appendChild(taskCard);
    });
}

/**
 * Event Listeners
 */

// Mostra o formulário de adição de tarefa
addTaskBtn.addEventListener('click', () => {
    addTaskFormContainer.classList.remove('hidden');
    addTaskBtn.classList.add('hidden');
});

// Esconde o formulário
cancelTaskBtn.addEventListener('click', () => {
    addTaskFormContainer.classList.add('hidden');
    addTaskBtn.classList.remove('hidden');
    taskForm.reset();
});

// Manipula a submissão do formulário
taskForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const taskName = document.getElementById('taskName').value;
    const taskTime = document.getElementById('taskTime').value;
    const taskVisual = document.getElementById('taskVisual').value;
    const taskRepeat = document.getElementById('taskRepeat').value;
    const taskVibration = document.getElementById('taskVibration').value;

    let imageUrl = null;

    // Lógica para carregar imagem via FileReader (simulando upload)
    if (taskImageFile.files.length > 0) {
        const file = taskImageFile.files[0];
        const reader = new FileReader();
        reader.onload = (event) => {
            imageUrl = event.target.result;
            addNewTask(taskName, taskTime, taskVisual, taskRepeat, taskVibration, imageUrl);
        };
        reader.readAsDataURL(file);
    } else {
        addNewTask(taskName, taskTime, taskVisual, taskRepeat, taskVibration, imageUrl);
    }
});

// Função para adicionar a nova tarefa ao array
function addNewTask(name, time, visual, repeat, vibration, image) {
    const newTask = {
        id: Date.now().toString(), // ID único
        name,
        time,
        visual,
        image,
        repeat,
        vibration,
        completed: false
    };

    tasks.push(newTask);
    saveTasks();
    renderTimeline();

    // Esconde o formulário e limpa
    addTaskFormContainer.classList.add('hidden');
    addTaskBtn.classList.remove('hidden');
    taskForm.reset();
    
    // Configura a notificação/orientação sensorial
    scheduleNotification(newTask);
}

// Manipulador de Checklist (Delegação de Eventos)
timeline.addEventListener('click', (e) => {
    const checklistItem = e.target.closest('.checklist-item');
    if (checklistItem) {
        const taskId = checklistItem.dataset.taskId;
        toggleTaskCompletion(taskId);
    }
});

function toggleTaskCompletion(taskId) {
    const taskIndex = tasks.findIndex(t => t.id === taskId);
    if (taskIndex > -1) {
        tasks[taskIndex].completed = !tasks[taskIndex].completed;
        saveTasks();
        renderTimeline();
        
        // feedback sensorial ao marcar
        if (tasks[taskIndex].completed) {
            simpleCheckSound.play();
        }
    }
}

function deleteTask(taskId) {
    tasks = tasks.filter(t => t.id !== taskId);
    saveTasks();
    renderTimeline();
}

/**
 * Funcionalidades Intermediárias: Notificações, Vibrações e Sons
 */

// Solicita permissão de notificação (para web)
function requestNotificationPermission() {
    if ('Notification' in window) {
        Notification.requestPermission();
    }
}

// Função para agendar notificação e orientação sensorial
function scheduleNotification(task) {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
        // Se a notificação não puder ser usada, agendamos apenas o feedback sensorial
        scheduleSensoryFeedback(task);
        return;
    }

    const [hours, minutes] = task.time.split(':').map(Number);
    const now = new Date();
    const scheduledTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0);

    let delay = scheduledTime.getTime() - now.getTime();

    if (delay > 0) {
        setTimeout(() => {
            new Notification('⏰ Hora da Tarefa!', {
                body: `Está na hora de: ${task.name}`,
                icon: 'icon.png' // Ícone do aplicativo
            });
            
            // Toca o som ou vibra junto com a notificação
            handleSensoryFeedback(task.vibration);
        }, delay);
    }
}

// Configura o feedback sensorial (vibração/som)
function handleSensoryFeedback(setting) {
    if (setting === 'sound-chime') {
        chimeSound.play();
    } else if (setting === 'vibrate-short') {
        if ('vibrate' in navigator) {
            navigator.vibrate(200); // 200ms de vibração
        }
    } else if (setting === 'vibrate-long') {
        if ('vibrate' in navigator) {
            navigator.vibrate(500); // 500ms de vibração
        }
    }
}

// Agenda feedback sensorial (como fallback para a notificação)
function scheduleSensoryFeedback(task) {
    const [hours, minutes] = task.time.split(':').map(Number);
    const now = new Date();
    const scheduledTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0);

    let delay = scheduledTime.getTime() - now.getTime();

    if (delay > 0) {
        setTimeout(() => {
            handleSensoryFeedback(task.vibration);
        }, delay);
    }
}

/**
 * Inicialização
 */
document.addEventListener('DOMContentLoaded', () => {
    renderTimeline();
    requestNotificationPermission();

    // Reagenda notificações para todas as tarefas salvas
    tasks.forEach(task => scheduleNotification(task));
});