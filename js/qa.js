document.addEventListener('DOMContentLoaded', () => {
    const askForm = document.getElementById('ask-form');
    const qaList = document.getElementById('qa-list');
    const emptyState = document.getElementById('empty-state');
    const questionCount = document.getElementById('question-count');

    // Default mock data to populate the board if empty
    const defaultData = [
        {
            id: 1,
            author: "Dr. Forensic",
            title: "How to identify check washing?",
            body: "Check washing often removes standard ballpoint pen ink but leaves a faint trace or disrupts the paper fibers. What filters in the workspace are best for this?",
            date: new Date(Date.now() - 86400000 * 2).toLocaleDateString() // 2 days ago
        },
        {
            id: 2,
            author: "Alice Student",
            title: "Best color channel for blue ink?",
            body: "I'm trying to differentiate between two blue pens. If I use the Red isolation filter, one disappears but the other doesn't. Is this an infrared luminescence effect?",
            date: new Date(Date.now() - 86400000).toLocaleDateString() // 1 day ago
        }
    ];

    // Load data from localStorage
    function loadQuestions() {
        let questions = JSON.parse(localStorage.getItem('docuExamQA'));
        
        if (!questions) {
            questions = defaultData;
            saveQuestions(questions);
        }
        
        return questions;
    }

    function saveQuestions(questions) {
        localStorage.setItem('docuExamQA', JSON.stringify(questions));
    }

    function renderQuestions() {
        const questions = loadQuestions();
        
        // Clear list except for empty state
        qaList.innerHTML = '';
        
        if (questions.length === 0) {
            qaList.appendChild(emptyState);
            emptyState.style.display = 'block';
        } else {
            // Render from newest to oldest
            const sorted = [...questions].reverse();
            
            sorted.forEach(q => {
                const li = document.createElement('li');
                li.className = 'list-group-item p-4';
                li.innerHTML = `
                    <div class="d-flex w-100 justify-content-between mb-2">
                        <h5 class="mb-1 text-primary fw-bold">${q.title}</h5>
                        <small class="text-muted"><i class="fa-regular fa-calendar me-1"></i>${q.date}</small>
                    </div>
                    <p class="mb-2">${q.body}</p>
                    <small class="text-muted">
                        <i class="fa-solid fa-user-circle me-1"></i> Posted by <strong>${q.author}</strong>
                    </small>
                `;
                qaList.appendChild(li);
            });
        }
        
        questionCount.innerText = questions.length;
    }

    // Handle form submission
    askForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const author = document.getElementById('author-name').value;
        const title = document.getElementById('question-title').value;
        const body = document.getElementById('question-body').value;
        
        const questions = loadQuestions();
        
        const newQuestion = {
            id: Date.now(),
            author: author,
            title: title,
            body: body,
            date: new Date().toLocaleDateString()
        };
        
        questions.push(newQuestion);
        saveQuestions(questions);
        
        // Reset form and re-render
        askForm.reset();
        renderQuestions();
        
        // Optional: Show a brief alert/toast
        alert("Your question has been posted to the board!");
    });

    // Initial render
    renderQuestions();
});
