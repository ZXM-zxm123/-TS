interface Card {
  id: number;
  icon: string;
  isFlipped: boolean;
  isMatched: boolean;
}

interface GameState {
  cards: Card[];
  flippedCards: Card[];
  moves: number;
  matchedPairs: number;
  totalPairs: number;
  isPlaying: boolean;
  startTime: number;
  timerInterval: number | null;
  elapsedTime: number;
  difficulty: '4x4' | '6x6';
  isProcessing: boolean;
}

interface ScoreData {
  bestTime: number;
  bestMoves: number;
}

interface BestScores {
  '4x4': ScoreData;
  '6x6': ScoreData;
}

const ICONS_4x4 = ['🍎', '🍊', '🍋', '🍇', '🍓', '🍒', '🥝', '🍑'];
const ICONS_6x6 = ['🍎', '🍊', '🍋', '🍇', '🍓', '🍒', '🥝', '🍑', '🍍', '🥭', '🍈', '🍅', '🌽', '🥕', '🥦', '🍆', '🌶️', '🫑'];

const STORAGE_KEY = 'memoryGameBestScores';

class MemoryGame {
  private state: GameState;
  private bestScores: BestScores;
  
  private boardElement: HTMLElement;
  private movesElement: HTMLElement;
  private timerElement: HTMLElement;
  private pairsElement: HTMLElement;
  private bestTimeElement: HTMLElement;
  private bestMovesElement: HTMLElement;
  private difficultySelect: HTMLSelectElement;
  private themeSelect: HTMLSelectElement;
  private restartButton: HTMLElement;
  private victoryModal: HTMLElement;
  private starsDisplay: HTMLElement;
  private finalMoves: HTMLElement;
  private finalTime: HTMLElement;
  private playAgainButton: HTMLElement;

  constructor() {
    this.state = this.createInitialState('4x4');
    this.bestScores = this.loadBestScores();
    
    this.boardElement = document.getElementById('game-board') as HTMLElement;
    this.movesElement = document.getElementById('moves') as HTMLElement;
    this.timerElement = document.getElementById('timer') as HTMLElement;
    this.pairsElement = document.getElementById('pairs') as HTMLElement;
    this.bestTimeElement = document.getElementById('best-time') as HTMLElement;
    this.bestMovesElement = document.getElementById('best-moves') as HTMLElement;
    this.difficultySelect = document.getElementById('difficulty') as HTMLSelectElement;
    this.themeSelect = document.getElementById('theme') as HTMLSelectElement;
    this.restartButton = document.getElementById('restart-btn') as HTMLElement;
    this.victoryModal = document.getElementById('victory-modal') as HTMLElement;
    this.starsDisplay = document.getElementById('stars-display') as HTMLElement;
    this.finalMoves = document.getElementById('final-moves') as HTMLElement;
    this.finalTime = document.getElementById('final-time') as HTMLElement;
    this.playAgainButton = document.getElementById('play-again-btn') as HTMLElement;

    this.initializeEventListeners();
    this.loadTheme();
    this.startNewGame();
  }

  private createInitialState(difficulty: '4x4' | '6x6'): GameState {
    const gridSize = difficulty === '4x4' ? 4 : 6;
    const totalCards = gridSize * gridSize;
    const totalPairs = totalCards / 2;

    return {
      cards: [],
      flippedCards: [],
      moves: 0,
      matchedPairs: 0,
      totalPairs,
      isPlaying: false,
      startTime: 0,
      timerInterval: null,
      elapsedTime: 0,
      difficulty,
      isProcessing: false
    };
  }

  private loadBestScores(): BestScores {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return this.getDefaultScores();
      }
    }
    return this.getDefaultScores();
  }

  private getDefaultScores(): BestScores {
    return {
      '4x4': { bestTime: Infinity, bestMoves: Infinity },
      '6x6': { bestTime: Infinity, bestMoves: Infinity }
    };
  }

  private saveBestScores(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.bestScores));
  }

  private updateBestScores(difficulty: '4x4' | '6x6', time: number, moves: number): void {
    const scores = this.bestScores[difficulty];
    let updated = false;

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
  }

  private displayBestScores(): void {
    const scores = this.bestScores[this.state.difficulty];
    
    if (scores.bestTime === Infinity) {
      this.bestTimeElement.textContent = '--:--';
    } else {
      this.bestTimeElement.textContent = this.formatTime(scores.bestTime);
    }

    if (scores.bestMoves === Infinity) {
      this.bestMovesElement.textContent = '--';
    } else {
      this.bestMovesElement.textContent = scores.bestMoves.toString();
    }
  }

  private generateCards(): Card[] {
    const icons = this.state.difficulty === '4x4' ? ICONS_4x4 : ICONS_6x6;
    const pairsNeeded = this.state.totalPairs;
    const selectedIcons = icons.slice(0, pairsNeeded);
    
    const cardPairs: Card[] = [];
    let id = 0;

    for (const icon of selectedIcons) {
      cardPairs.push({ id: id++, icon, isFlipped: false, isMatched: false });
      cardPairs.push({ id: id++, icon, isFlipped: false, isMatched: false });
    }

    return this.shuffleArray(cardPairs);
  }

  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  private renderBoard(): void {
    this.boardElement.innerHTML = '';
    this.boardElement.dataset.size = this.state.difficulty;

    for (const card of this.state.cards) {
      const cardElement = document.createElement('div');
      cardElement.className = 'card';
      cardElement.dataset.id = card.id.toString();
      
      if (card.isFlipped) cardElement.classList.add('flipped');
      if (card.isMatched) cardElement.classList.add('matched');

      cardElement.innerHTML = `
        <div class="card-inner">
          <div class="card-back"></div>
          <div class="card-front">${card.icon}</div>
        </div>
      `;

      cardElement.addEventListener('click', () => this.handleCardClick(card));
      this.boardElement.appendChild(cardElement);
    }
  }

  private handleCardClick(card: Card): void {
    if (this.state.isProcessing) return;
    if (card.isFlipped || card.isMatched) return;
    if (this.state.flippedCards.length >= 2) return;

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
  }

  private flipCard(card: Card): void {
    card.isFlipped = true;
    const cardElement = this.boardElement.querySelector(`[data-id="${card.id}"]`) as HTMLElement;
    cardElement.classList.add('flipped');
  }

  private unflipCards(): void {
    for (const card of this.state.flippedCards) {
      card.isFlipped = false;
      const cardElement = this.boardElement.querySelector(`[data-id="${card.id}"]`) as HTMLElement;
      cardElement.classList.remove('flipped');
    }
    this.state.flippedCards = [];
    this.state.isProcessing = false;
  }

  private checkForMatch(): void {
    this.state.isProcessing = true;
    const [card1, card2] = this.state.flippedCards;

    if (card1.icon === card2.icon) {
      this.handleMatch(card1, card2);
    } else {
      setTimeout(() => this.unflipCards(), 1500);
    }
  }

  private handleMatch(card1: Card, card2: Card): void {
    card1.isMatched = true;
    card2.isMatched = true;

    const element1 = this.boardElement.querySelector(`[data-id="${card1.id}"]`) as HTMLElement;
    const element2 = this.boardElement.querySelector(`[data-id="${card2.id}"]`) as HTMLElement;

    element1.classList.add('matched');
    element2.classList.add('matched');

    this.state.matchedPairs++;
    this.state.flippedCards = [];
    this.state.isProcessing = false;

    this.updateStats();

    if (this.state.matchedPairs === this.state.totalPairs) {
      this.endGame();
    }
  }

  private startGame(): void {
    this.state.isPlaying = true;
    this.state.startTime = Date.now();
    this.state.timerInterval = window.setInterval(() => this.updateTimer(), 1000);
  }

  private updateTimer(): void {
    this.state.elapsedTime = Math.floor((Date.now() - this.state.startTime) / 1000);
    this.timerElement.textContent = this.formatTime(this.state.elapsedTime);
  }

  private formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  private updateStats(): void {
    this.movesElement.textContent = this.state.moves.toString();
    this.pairsElement.textContent = `${this.state.matchedPairs}/${this.state.totalPairs}`;
  }

  private calculateStars(): number {
    const pairs = this.state.totalPairs;
    const moves = this.state.moves;
    const optimal = pairs;
    const good = pairs * 2;
    const average = pairs * 3;

    if (moves <= good) return 3;
    if (moves <= average) return 2;
    return 1;
  }

  private endGame(): void {
    if (this.state.timerInterval) {
      clearInterval(this.state.timerInterval);
      this.state.timerInterval = null;
    }
    this.state.isPlaying = false;

    this.updateBestScores(this.state.difficulty, this.state.elapsedTime, this.state.moves);
    this.showVictoryModal();
  }

  private showVictoryModal(): void {
    const stars = this.calculateStars();
    let starsHtml = '';
    for (let i = 0; i < 3; i++) {
      const starClass = i < stars ? 'star' : 'star empty';
      starsHtml += `<span class="${starClass}">⭐</span>`;
    }

    this.starsDisplay.innerHTML = starsHtml;
    this.finalMoves.textContent = this.state.moves.toString();
    this.finalTime.textContent = this.formatTime(this.state.elapsedTime);

    this.victoryModal.classList.add('show');
  }

  private hideVictoryModal(): void {
    this.victoryModal.classList.remove('show');
  }

  private startNewGame(): void {
    if (this.state.timerInterval) {
      clearInterval(this.state.timerInterval);
    }

    const difficulty = this.difficultySelect.value as '4x4' | '6x6';
    this.state = this.createInitialState(difficulty);
    this.state.cards = this.generateCards();

    this.renderBoard();
    this.updateStats();
    this.displayBestScores();
    this.timerElement.textContent = '00:00';
    this.hideVictoryModal();
  }

  private loadTheme(): void {
    const savedTheme = localStorage.getItem('memoryGameTheme') || 'light';
    this.themeSelect.value = savedTheme;
    this.applyTheme(savedTheme);
  }

  private applyTheme(theme: string): void {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('memoryGameTheme', theme);
  }

  private initializeEventListeners(): void {
    this.restartButton.addEventListener('click', () => this.startNewGame());
    this.playAgainButton.addEventListener('click', () => this.startNewGame());

    this.difficultySelect.addEventListener('change', () => this.startNewGame());

    this.themeSelect.addEventListener('change', (e) => {
      const target = e.target as HTMLSelectElement;
      this.applyTheme(target.value);
    });

    this.victoryModal.addEventListener('click', (e) => {
      if (e.target === this.victoryModal) {
        this.hideVictoryModal();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.hideVictoryModal();
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new MemoryGame();
});
