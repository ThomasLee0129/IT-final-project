let name;

const continueGameButton = document.getElementById('continueGame');
const singlePlayerGameButton = document.getElementById("singlePlayerGame");
const createMultiplayerRoomButton = document.getElementById("createMultiplayerRoom");
const joinMultiplayerRoomButton = document.getElementById("joinMultiplayerRoom");

continueGameButton.addEventListener('click', function() {
    console.log("繼續遊戲");
});

singlePlayerGameButton.addEventListener('click', function() {
    console.log("單人遊戲");
    window.location.href = "../html/gamePreparationArea.html";
});

createMultiplayerRoomButton.addEventListener('click', function() {
    console.log("建立房間");
    alert("尚未開放多人遊戲");
});

joinMultiplayerRoomButton.addEventListener('click', function() {
    console.log("加入房間");
    alert("尚未開放多人遊戲");
});