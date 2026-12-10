// 獲取所有主要的按鈕元素
const pauseButton = document.getElementById('pauseButton');
const startGameButton = document.getElementById('startGameButton');
const levelMonsterButton = document.getElementById('levelMonsterButton');

// 為暫停遊戲按鈕添加事件監聽器
if (pauseButton) {
    pauseButton.addEventListener('click', function() {
        console.log("--- 遊戲已暫停 ---");
        alert("遊戲已暫停！請點擊繼續或重置。");
        window.location.href = "../index.html";
        // TODO: 在這裡加入實際的暫停邏輯，例如設置一個全域狀態變數為 'paused'
    });
}

// 為開始遊戲按鈕添加事件監聽器
if (startGameButton) {
    startGameButton.addEventListener('click', function() {
        console.log("--- 開始遊戲 ---");
        alert("遊戲開始！進入主戰鬥流程。");
        // TODO: 在這裡加入初始化遊戲狀態和場景的邏輯
    });
}

// 為關卡怪物按鈕添加事件監聽器
if (levelMonsterButton) {
    levelMonsterButton.addEventListener('click', function() {
        console.log("--- 呼叫關卡怪物 ---");
        alert("正在載入本關卡的怪物資訊...");
        // TODO: 在這裡加入載入或生成當前關卡怪物的邏輯
    });
}