var ICONS_4x4 = ['🍎', '🍊', '🍋', '🍇', '🍓', '🍒', '🥝', '🍑'];
var ICONS_6x6 = ['🍎', '🍊', '🍋', '🍇', '🍓', '🍒', '🥝', '🍑', '🍍', '🥭', '🍈', '🍅', '🌽', '🥕', '🥦', '🍆', '🌶️', '🫑'];

var STORAGE_KEY = 'memoryGameBestScores';

var MemoryGame = /** @class */ (function () {
    function MemoryGame() {
        this.state = this.createInitialState('4x4');
        this.bestScores = this.loadBestScores();
        this.boardElement = document.getElementById('game-board');
        this.movesElement = document.getElementById('moves');
        this.timerElement = document.getElementById('timer');
        this.pairsElement = document.getElementById('pairs');
        this.bestTimeElement = document.getElementById('best-time');
        this.bestMovesElement = document.getElementById('best-moves');
        this.difficultySelect = document.getElementById('difficulty');
        this.themeSelect = document.getElementById('theme');
        this.restartButton = document.getElementById('restart-btn');
        this.victoryModal = document.getElementById('victory-modal');
        this.starsDisplay = document.getElementById('stars-display');
        this.finalMoves = document.getElementById('final-moves');
        this.finalTime = document.getElementById('final-time');
        this.playAgainButton = document.getElementById('play-again-btn');
        this.initializeEventListeners();
        this.loadTheme();
        this.startNewGame();
    }
    MemoryGame.prototype.createInitialState = function (difficulty) {
        var gridSize = difficulty === '4x4' ? 4 : 6;
        var totalCards = gridSize * gridSize;
        var totalPairs = totalCards / 2;
        return {
            cards: [],
            flippedCards: [],
            moves: 0,
            matchedPairs: 0,
            totalPairs: totalPairs,
            isPlaying: false,
            startTime: 0,
            timerInterval: null,
            elapsedTime: 0,
            difficulty: difficulty,
            isProcessing: false
        };
    };
    MemoryGame.prototype.loadBestScores = function () {
        var saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            try {
                return JSON.parse(saved);
            }
            catch (_a) {
                return this.getDefaultScores();
            }
        }
        return this.getDefaultScores();
    };
    MemoryGame.prototype.getDefaultScores = function () {
        return {
            '4x4': { bestTime: Infinity, bestMoves: Infinity },
            '6x6': { bestTime: Infinity, bestMoves: Infinity }
        };
    };
    MemoryGame.prototype.saveBestScores = function () {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.bestScores));
    };
    MemoryGame.prototype.updateBestScores = function (difficulty, time, moves) {
        var scores = this.bestScores[difficulty];
        var updated = false;
        if (time < scores.bestTime) {
            scores.bestTime = time;
            updated = true;
        }
        if (moves < scores.bestMoves) {
            scores.bestMoves = moves;
            updated = true;
        }
        if (updated) {
            this.saveBestScores();
            this.displayBestScores();
        }
    };
    MemoryGame.prototype.displayBestScores = function () {
        var scores = this.bestScores[this.state.difficulty];
        if (scores.bestTime === Infinity) {
            this.bestTimeElement.textContent = '--:--';
        }
        else {
            this.bestTimeElement.textContent = this.formatTime(scores.bestTime);
        }
        if (scores.bestMoves === Infinity) {
            this.bestMovesElement.textContent = '--';
        }
        else {
            this.bestMovesElement.textContent = scores.bestMoves.toString();
        }
    };
    MemoryGame.prototype.generateCards = function () {
        var icons = this.state.difficulty === '4x4' ? ICONS_4x4 : ICONS_6x6;
        var pairsNeeded = this.state.totalPairs;
        var selectedIcons = icons.slice(0, pairsNeeded);
        var cardPairs = [];
        var id = 0;
        for (var _i = 0, selectedIcons_1 = selectedIcons; _i < selectedIcons_1.length; _i++) {
            var icon = selectedIcons_1[_i];
            cardPairs.push({ id: id++, icon: icon, isFlipped: false, isMatched: false });
            cardPairs.push({ id: id++, icon: icon, isFlipped: false, isMatched: false });
        }
        return this.shuffleArray(cardPairs);
    };
    MemoryGame.prototype.shuffleArray = function (array) {
        var shuffled = array.slice();
        for (var i = shuffled.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            _a = [shuffled[j], shuffled[i]], shuffled[i] = _a[0], shuffled[j] = _a[1];
        }
        return shuffled;
        var _a;
    };
    MemoryGame.prototype.renderBoard = function () {
        var _this = this;
        this.boardElement.innerHTML = '';
        this.boardElement.dataset.size = this.state.difficulty;
        var _loop_1 = function (card) {
            var cardElement = document.createElement('div');
            cardElement.className = 'card';
            cardElement.dataset.id = card.id.toString();
            if (card.isFlipped)
                cardElement.classList.add('flipped');
            if (card.isMatched)
                cardElement.classList.add('matched');
            cardElement.innerHTML = "\n        <div class=\"card-inner\">\n          <div class=\"card-back\"></div>\n          <div class=\"card-front\">" + card.icon + "</div>\n        </div>\n      ";
            cardElement.addEventListener('click', function () { return _this.handleCardClick(card); });
            this_1.boardElement.appendChild(cardElement);
        };
        var this_1 = this;
        for (var _i = 0, _a = this.state.cards; _i < _a.length; _i++) {
            var card = _a[_i];
            _loop_1(card);
        }
    };
    MemoryGame.prototype.handleCardClick = function (card) {
        if (this.state.isProcessing)
            return;
        if (card.isFlipped || card.isMatched)
            return;
        if (this.state.flippedCards.length >= 2)
            return;
        if (!this.state.isPlaying) {
            this.startGame();
        }
        this.flipCard(card);
        this.state.flippedCards.push(card);
        if (this.state.flippedCards.length === 2) {
            this.state.moves++;
            this.updateStats();
            this.checkForMatch();
        }
    };
    MemoryGame.prototype.flipCard = function (card) {
        card.isFlipped = true;
        var cardElement = this.boardElement.querySelector("[data-id=\"" + card.id + "\"]");
        cardElement.classList.add('flipped');
    };
    MemoryGame.prototype.unflipCards = function () {
        for (var _i = 0, _a = this.state.flippedCards; _i < _a.length; _i++) {
            var card = _a[_i];
            card.isFlipped = false;
            var cardElement = this.boardElement.querySelector("[data-id=\"" + card.id + "\"]");
            cardElement.classList.remove('flipped');
        }
        this.state.flippedCards = [];
        this.state.isProcessing = false;
    };
    MemoryGame.prototype.checkForMatch = function () {
        var _this = this;
        this.state.isProcessing = true;
        var _a = this.state.flippedCards, card1 = _a[0], card2 = _a[1];
        if (card1.icon === card2.icon) {
            this.handleMatch(card1, card2);
        }
        else {
            setTimeout(function () { return _this.unflipCards(); }, 1000);
        }
    };
    MemoryGame.prototype.handleMatch = function (card1, card2) {
        card1.isMatched = true;
        card2.isMatched = true;
        var element1 = this.boardElement.querySelector("[data-id=\"" + card1.id + "\"]");
        var element2 = this.boardElement.querySelector("[data-id=\"" + card2.id + "\"]");
        element1.classList.add('matched');
        element2.classList.add('matched');
        this.state.matchedPairs++;
        this.state.flippedCards = [];
        this.state.isProcessing = false;
        this.updateStats();
        if (this.state.matchedPairs === this.state.totalPairs) {
            this.endGame();
        }
    };
    MemoryGame.prototype.startGame = function () {
        var _this = this;
        this.state.isPlaying = true;
        this.state.startTime = Date.now();
        this.state.timerInterval = window.setInterval(function () { return _this.updateTimer(); }, 1000);
    };
    MemoryGame.prototype.updateTimer = function () {
        this.state.elapsedTime = Math.floor((Date.now() - this.state.startTime) / 1000);
        this.timerElement.textContent = this.formatTime(this.state.elapsedTime);
    };
    MemoryGame.prototype.formatTime = function (seconds) {
        var mins = Math.floor(seconds / 60);
        var secs = seconds % 60;
        return mins.toString().padStart(2, '0') + ":" + secs.toString().padStart(2, '0');
    };
    MemoryGame.prototype.updateStats = function () {
        this.movesElement.textContent = this.state.moves.toString();
        this.pairsElement.textContent = this.state.matchedPairs + "/" + this.state.totalPairs;
    };
    MemoryGame.prototype.calculateStars = function () {
        var pairs = this.state.totalPairs;
        var moves = this.state.moves;
        var optimal = pairs;
        var good = pairs * 2;
        var average = pairs * 3;
        if (moves <= good)
            return 3;
        if (moves <= average)
            return 2;
        return 1;
    };
    MemoryGame.prototype.endGame = function () {
        if (this.state.timerInterval) {
            clearInterval(this.state.timerInterval);
            this.state.timerInterval = null;
        }
        this.state.isPlaying = false;
        this.updateBestScores(this.state.difficulty, this.state.elapsedTime, this.state.moves);
        this.showVictoryModal();
    };
    MemoryGame.prototype.showVictoryModal = function () {
        var stars = this.calculateStars();
        var starsHtml = '';
        for (var i = 0; i < 3; i++) {
            var starClass = i < stars ? 'star' : 'star empty';
            starsHtml += "<span class=\"" + starClass + "\">⭐</span>";
        }
        this.starsDisplay.innerHTML = starsHtml;
        this.finalMoves.textContent = this.state.moves.toString();
        this.finalTime.textContent = this.formatTime(this.state.elapsedTime);
        this.victoryModal.classList.add('show');
    };
    MemoryGame.prototype.hideVictoryModal = function () {
        this.victoryModal.classList.remove('show');
    };
    MemoryGame.prototype.startNewGame = function () {
        if (this.state.timerInterval) {
            clearInterval(this.state.timerInterval);
        }
        var difficulty = this.difficultySelect.value;
        this.state = this.createInitialState(difficulty);
        this.state.cards = this.generateCards();
        this.renderBoard();
        this.updateStats();
        this.displayBestScores();
        this.timerElement.textContent = '00:00';
        this.hideVictoryModal();
    };
    MemoryGame.prototype.loadTheme = function () {
        var savedTheme = localStorage.getItem('memoryGameTheme') || 'light';
        this.themeSelect.value = savedTheme;
        this.applyTheme(savedTheme);
    };
    MemoryGame.prototype.applyTheme = function (theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('memoryGameTheme', theme);
    };
    MemoryGame.prototype.initializeEventListeners = function () {
        var _this = this;
        this.restartButton.addEventListener('click', function () { return _this.startNewGame(); });
        this.playAgainButton.addEventListener('click', function () { return _this.startNewGame(); });
        this.difficultySelect.addEventListener('change', function () { return _this.startNewGame(); });
        this.themeSelect.addEventListener('change', function (e) {
            var target = e.target;
            _this.applyTheme(target.value);
        });
        this.victoryModal.addEventListener('click', function (e) {
            if (e.target === _this.victoryModal) {
                _this.hideVictoryModal();
            }
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                _this.hideVictoryModal();
            }
        });
    };
    return MemoryGame;
}());
document.addEventListener('DOMContentLoaded', function () {
    new MemoryGame();
});
