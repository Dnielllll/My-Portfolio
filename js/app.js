// app.js

document.addEventListener('DOMContentLoaded', () => {
  // Theme Toggle
  const themeToggleBtn = document.getElementById('theme-toggle');
  const sunIcon = document.getElementById('sun-icon');
  const moonIcon = document.getElementById('moon-icon');

  const savedTheme = localStorage.getItem('theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

  if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
    document.documentElement.classList.add('dark');
    sunIcon.style.display = 'block';
    moonIcon.style.display = 'none';
  } else {
    document.documentElement.classList.remove('dark');
    sunIcon.style.display = 'none';
    moonIcon.style.display = 'block';
  }

  themeToggleBtn.addEventListener('click', () => {
    document.documentElement.classList.toggle('dark');
    const isDark = document.documentElement.classList.contains('dark');

    if (isDark) {
      sunIcon.style.display = 'block';
      moonIcon.style.display = 'none';
      localStorage.setItem('theme', 'dark');
    } else {
      sunIcon.style.display = 'none';
      moonIcon.style.display = 'block';
      localStorage.setItem('theme', 'light');
    }
  });

  // Modals
  const contactModal = document.getElementById('contact-modal');
  const resumeModal = document.getElementById('resume-modal');

  document.getElementById('open-contact')?.addEventListener('click', () => {
    contactModal.classList.add('active');
  });

  document.getElementById('open-resume')?.addEventListener('click', () => {
    resumeModal.classList.add('active');
  });

  document.querySelectorAll('.close-modal').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.target.closest('.modal-overlay').classList.remove('active');
    });
  });

  // Copy Email
  const copyEmailBtn = document.getElementById('copy-email-btn');
  copyEmailBtn?.addEventListener('click', () => {
    navigator.clipboard.writeText("rivera.danieljimenez30@gmail.com");
    alert('Email copied to clipboard!');
  });

  // EmailJS Form
  const contactForm = document.getElementById('contact-form');
  const submitBtn = document.getElementById('submit-btn');

  if (contactForm) {
    emailjs.init("6HshNo8dXGMGorhX0");

    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();

      const originalText = submitBtn.innerHTML;
      submitBtn.innerHTML = 'Sending...';
      submitBtn.disabled = true;

      const templateParams = {
        name: this.user_name.value,
        title: this.subject.value,
        from_name: this.user_name.value,
        from_email: this.user_email.value,
        subject: this.subject.value,
        message: this.message.value,
        to_email: "rivera.danieljimenez30@gmail.com",
      };

      emailjs.send("service_yt3loay", "template_wubmldb", templateParams)
        .then(() => {
          return emailjs.send("service_yt3loay", "template_mm5oi89", templateParams);
        })
        .then(() => {
          alert('Email sent successfully!');
          contactForm.reset();
          contactModal.classList.remove('active');
        })
        .catch((error) => {
          console.error("FAILED...", error);
          alert('Failed to send email. Please try again.');
        })
        .finally(() => {
          submitBtn.innerHTML = originalText;
          submitBtn.disabled = false;
        });
    });
  }

  // Chat Bot Logic
  const chatbotFab = document.getElementById('chatbot-toggle');
  const chatbotWindow = document.getElementById('chatbot-window');
  const chatbotCloseBtn = document.getElementById('chatbot-close-btn');
  const chatOpenIcon = document.getElementById('chat-open-icon');
  const chatCloseIcon = document.getElementById('chat-close-icon');
  const chatText = document.getElementById('chat-text');

  const chatbotInput = document.getElementById('chatbot-input');
  const chatbotSend = document.getElementById('chatbot-send');
  const chatbotMessages = document.getElementById('chatbot-messages');

  let chatHistory = [
    {
      role: "bot",
      text: "Hello. I’m Daniel's AI assistant. I can help with his portfolio, projects, skills, experience, and other professional work-related questions.",
    }
  ];
  let isChatLoading = false;

  function toggleChat() {
    if (!chatbotWindow) return;
    const isOpen = chatbotWindow.classList.contains('active');
    if (isOpen) {
      chatbotWindow.classList.remove('active');
      chatbotFab.classList.remove('open');
      chatOpenIcon.style.display = 'block';
      chatCloseIcon.style.display = 'none';
      chatText.style.display = 'block';
    } else {
      chatbotWindow.classList.add('active');
      chatbotFab.classList.add('open');
      chatOpenIcon.style.display = 'none';
      chatCloseIcon.style.display = 'block';
      chatText.style.display = 'none';
      scrollToBottom();
    }
  }

  chatbotFab?.addEventListener('click', toggleChat);
  chatbotCloseBtn?.addEventListener('click', toggleChat);

  function scrollToBottom() {
    if (chatbotMessages) {
      chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
    }
  }

  function appendMessage(role, text) {
    if (!chatbotMessages) return;
    const msgDiv = document.createElement('div');
    msgDiv.className = `chat-msg ${role}-msg`;

    if (role === 'bot') {
      msgDiv.innerHTML = `
        <div class="chat-msg-header">
          <img src="./src/assets/syd.jpg" alt="Daniel" class="chat-msg-avatar">
          <span>Daniel</span>
        </div>
        <div class="chat-bubble"></div>
      `;
    } else {
      msgDiv.innerHTML = `
        <div class="chat-bubble"></div>
      `;
    }

    msgDiv.querySelector('.chat-bubble').textContent = text;
    chatbotMessages.appendChild(msgDiv);
    scrollToBottom();
  }

  function showLoading() {
    if (!chatbotMessages) return;
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'chat-msg bot-msg chat-loading';
    loadingDiv.innerHTML = `
      <div class="typing-indicator">
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
      </div>
    `;
    chatbotMessages.appendChild(loadingDiv);
    scrollToBottom();
  }

  function removeLoading() {
    if (!chatbotMessages) return;
    const loadingDiv = chatbotMessages.querySelector('.chat-loading');
    if (loadingDiv) {
      loadingDiv.remove();
    }
  }

  async function sendMessage() {
    const text = chatbotInput.value.trim();
    if (!text || isChatLoading) return;

    // Add user message
    chatbotInput.value = '';
    appendMessage('user', text);

    // Prepare history
    const userMessage = { role: "user", text: text };
    chatHistory.push(userMessage);

    const apiHistory = chatHistory.slice(-8).map(msg => ({ role: msg.role, text: msg.text }));

    isChatLoading = true;
    chatbotSend.disabled = true;
    showLoading();

    try {
      const response = await fetch("/api/chat-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: apiHistory,
        }),
      });

      const data = await response.json();
      const botReply = data.reply || "Sorry, I am having trouble responding right now.";

      removeLoading();
      appendMessage('bot', botReply);
      chatHistory.push({ role: "bot", text: botReply });
    } catch (error) {
      console.error("Chat Error:", error);
      removeLoading();
      appendMessage('bot', "Error connecting to AI service.");
    } finally {
      isChatLoading = false;
      chatbotSend.disabled = false;
      scrollToBottom();
      chatbotInput.focus();
    }
  }

  chatbotSend?.addEventListener('click', sendMessage);
  chatbotInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendMessage();
  });
});
