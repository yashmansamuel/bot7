const loginBox=document.getElementById('loginBox');
const chatApp=document.getElementById('chatApp');
const usernameInput=document.getElementById('username');
const userCodeInput=document.getElementById('usercode');
const profileCircle=document.getElementById('profileCircle');
const profileCode=document.getElementById('profileCode');
const chatList=document.getElementById('chatList');
const chatHeader=document.getElementById('chatHeader');
const messages=document.getElementById('messages');
const messageInput=document.getElementById('messageInput');
const userSearch=document.getElementById('userSearch');
const themeToggle=document.getElementById('themeToggle');
const themeMenu = document.getElementById('themeMenu');
const welcomeModal = document.getElementById('welcomeModal');
const modalUserName = document.getElementById('modalUserName');
const modalUserCode = document.getElementById('modalUserCode');
const memoryCircle = document.getElementById('memoryCircle');
const memoryPage = document.getElementById('memoryPage');
const memoryContent = document.getElementById('memoryContent');
let users=JSON.parse(localStorage.getItem('users')||'[]');
let currentUserName,currentUserID;
let currentChatID, currentChatName;
let messageCounts = JSON.parse(localStorage.getItem('messageCounts') || '{}');
let clickCount = 0;
const TEMP_EXPIRY_DAYS = 7;

// Tokenize function: split into words/tokens
function tokenize(text) {
    if (!text || typeof text !== 'string') return [];
    return text.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter(word => word.length > 0);
}

// Clean temporary storage older than 7 days
function cleanTempStorage() {
    const tempKey = 'temp_memory';
    let tempData = JSON.parse(localStorage.getItem(tempKey) || '[]');
    const now = Date.now();
    tempData = tempData.filter(entry => now - entry.timestamp < TEMP_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
    localStorage.setItem(tempKey, JSON.stringify(tempData));
}

// Save to temporary memory
function saveToTempMemory(chatId, text, senderName) {
    cleanTempStorage();
    const tokens = tokenize(text);
    const tempKey = 'temp_memory';
    let tempData = JSON.parse(localStorage.getItem(tempKey) || '[]');
    tempData.push({
        chatId,
        senderName,
        tokens,
        timestamp: Date.now()
    });
    localStorage.setItem(tempKey, JSON.stringify(tempData));
}

// Load and display memory page
function showMemoryPage() {
    cleanTempStorage();
    const tempKey = 'temp_memory';
    const tempData = JSON.parse(localStorage.getItem(tempKey) || '[]');
    let content = '';
    users.forEach(user => {
        const userChatsKey = `chat_${user.code}`;
        const userChats = JSON.parse(localStorage.getItem(userChatsKey) || '[]');
        let userTokens = userChats.map(msg => tokenize(msg.text)).flat();
        userTokens = userTokens.filter(t => t && t.length > 0 && t !== 'undefined');
        let userTempTokens = tempData.filter(entry => entry.chatId === user.code).flatMap(entry => entry.tokens || []);
        userTempTokens = userTempTokens.filter(t => t && t.length > 0 && t !== 'undefined');
        const allTokens = [...new Set([...userTokens, ...userTempTokens])];
        content += `
            <div class="user-data-section">
                <div class="user-title">${user.name} (Code: ${user.code})</div>
                <div class="tokens-list">
                    ${allTokens.map(token => `<span class="token">${token}</span>`).join('')}
                </div>
                <small>Long-term: ${userTokens.length} tokens | Temp (1 week): ${userTempTokens.length} tokens</small>
            </div>
        `;
    });
    memoryContent.innerHTML = content;
    memoryPage.style.display = 'block';
}

function closeMemoryPage() {
    memoryPage.style.display = 'none';
}

// Triple click handler
memoryCircle.addEventListener('click', () => {
    clickCount++;
    if (clickCount === 3) {
        showMemoryPage();
        clickCount = 0;
    }
    setTimeout(() => clickCount = 0, 1000);
});

function generateUniqueCode(){
    let code;
    do { code=Math.floor(Math.random()*(9999999-10000+1))+10000; }
    while(users.some(u=>u.code==code));
    return code;
}
function hashCode(code){ return btoa(code); }
function loginUser(){
    const name=usernameInput.value.trim();
    const codeInput=userCodeInput.value.trim();
    let user=null;
    if(codeInput){
        user=users.find(u=>u.code==codeInput);
        if(user){
            currentUserName=user.name;
            currentUserID=user.code;
            profileCircle.textContent=currentUserName[0].toUpperCase();
            profileCode.textContent=`Code: ${currentUserID}`;
            loginBox.style.display='none';
            chatApp.style.display='block';
            messages.innerHTML='';
            showWelcomeModal();
            return;
        }
    }
    if(!name && !codeInput) return alert("Enter a name or valid code!");
    const newCode=generateUniqueCode();
    const hashed=hashCode(newCode);
    const newName=name || ("User"+newCode);
    user={name:newName, code:newCode, hash:hashed};
    users.push(user);
    localStorage.setItem('users',JSON.stringify(users));
    currentUserName=user.name;
    currentUserID=user.code;
    profileCircle.textContent=currentUserName[0].toUpperCase();
    profileCode.textContent=`Code: ${currentUserID}`;
    loginBox.style.display='none';
    chatApp.style.display='block';
    messages.innerHTML='';
    showWelcomeModal();
}
function showWelcomeModal() {
    modalUserName.textContent = currentUserName;
    modalUserCode.textContent = currentUserID;
    welcomeModal.style.display = 'block';
}
function closeModal() {
    welcomeModal.style.display = 'none';
}
function setTheme(mode) {
    const isDark = mode === 'dark';
    document.body.classList.remove('dark', 'light');
    document.body.classList.add(mode);
    // Animate icon change
    themeToggle.style.transform = 'rotate(180deg)';
    setTimeout(() => {
        themeToggle.style.transform = 'rotate(0deg)';
    }, 300);
    themeMenu.style.display = 'none';
}
themeToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    themeMenu.style.display = themeMenu.style.display === 'none' ? 'flex' : 'none';
});
document.addEventListener('click', (e) => {
    if (!themeToggle.contains(e.target) && !themeMenu.contains(e.target)) {
        themeMenu.style.display = 'none';
    }
});
messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});
function searchUserByCode(){
    const codeInput=userSearch.value.trim();
    chatList.innerHTML='';
    if(!/^\d{5,7}$/.test(codeInput)) return;
    const matched=users.find(u=>u.code==codeInput);
    if(matched){
        const div=document.createElement('div');
        div.className='chat-item';
        div.textContent=`${matched.name} (${matched.code})`;
        div.onclick=()=>openChat(matched);
        chatList.appendChild(div);
    }
}
function openChat(user){
    if (currentChatID !== user.code) {
        messages.innerHTML = '';
        currentChatID = user.code;
        currentChatName = user.name;
        chatHeader.innerHTML = `Chat with ${user.name} (<span class="selectable">${user.code}</span>)`;
    }
    loadMessages();
}
function loadMessages(){
    if(!currentChatID) return;
    const count = messageCounts[currentChatID] || 0;
    const key = 'chat_' + currentChatID;
    const hist = JSON.parse(localStorage.getItem(key) || '[]');
    if(hist.length > count){
        const newMsgs = hist.slice(count);
        newMsgs.forEach(m => addMessage(m.text, m.type, m.senderName));
        messageCounts[currentChatID] = hist.length;
        localStorage.setItem('messageCounts', JSON.stringify(messageCounts));
    }
}
setInterval(loadMessages, 2000);
function sendMessage(){
    const text = messageInput.value.trim();
    if(!text || !currentChatID) return;
    addMessage(text, 'sent', currentUserName);
    saveMessage(currentChatID, text, 'sent', currentUserName);
    saveToTempMemory(currentChatID, text, currentUserName);
    // Update count for local send
    messageCounts[currentChatID] = (messageCounts[currentChatID] || 0) + 1;
    localStorage.setItem('messageCounts', JSON.stringify(messageCounts));
    messageInput.value = '';
}
function addMessage(text, type, senderName){
    const div = document.createElement('div');
    div.className = 'message ' + type;
    const senderDiv = document.createElement('div');
    senderDiv.className = 'message-sender';
    senderDiv.textContent = senderName;
    div.appendChild(senderDiv);
    const textDiv = document.createElement('div');
    textDiv.textContent = text;
    div.appendChild(textDiv);
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
}
function saveMessage(id, text, type, senderName){
    const key = 'chat_' + id;
    const hist = JSON.parse(localStorage.getItem(key) || '[]');
    hist.push({text, type, senderName});
    localStorage.setItem(key, JSON.stringify(hist));
    // Long-term save in chat
}