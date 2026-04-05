let timer = 30;
let gameOver = false;
let gameWon = false;
let gridSpacing = 40; // 網格大小
let radarAngle = 0;   // 雷達旋轉角度
let shakeTime = 0;    // 螢幕震動剩餘幀數

let cells = [];       // 儲存所有格子的陣列
let particles = [];   // 儲存煙火粒子的陣列
let targetCol, targetRow; // 目標格子的欄列位置
let cols, rows;       // 網格的總欄列數
let maxDist;          // 畫面最大距離 (用於計算顏色與提示圓)

function setup() {
  createCanvas(600, 600);
  frameRate(60);
  resetGame();
}

function draw() {
  background(0); // 黑色背景

  // 處理螢幕震動特效：透過偏移整個畫布來實現
  if (shakeTime > 0) {
    translate(random(-8, 8), random(-8, 8)); // 隨機水平與垂直偏移
    shakeTime--; // 隨時間遞減震動幀數
  }

  // 1. 繪製所有格子 (未翻開為黑色，翻開顯示距離顏色)
  drawCells();

  if (!gameOver) {
    // 2. 雷達掃描特效 (從畫布正中心旋轉)
    push();
    translate(width / 2, height / 2);
    rotate(radarAngle);
    // 雷達半透明綠色扇形
    fill(0, 255, 0, 25); 
    noStroke();
    arc(0, 0, width * 1.5, height * 1.5, 0, PI / 4);
    // 雷達主掃描線
    stroke(0, 255, 0);
    strokeWeight(2);
    line(0, 0, width, 0);
    pop();
    radarAngle += 0.04; // 控制雷達轉速

    // 3. 計算並更新上方倒數計時
    if (frameCount % 60 === 0 && timer > 0) {
      timer--;
    }
    if (timer <= 0) {
      gameOver = true;
    }

    // 4. 顯示最上方的資訊面板 (加一層半透明底色讓字更清楚)
    fill(0, 200);
    noStroke();
    rect(0, 0, width, 50);

    fill(255); // 白色文字
    textSize(24);
    textAlign(CENTER, CENTER);
    text(`⏳ 倒數: ${timer} 秒    🚩 找出最紅的目標點!`, width / 2, 25);

  } else {
    // 遊戲結束畫面
    fill(0, 200); // 蓋上一層半透明黑
    rect(0, 0, width, height);
    fill(255);
    textSize(40);
    textAlign(CENTER, CENTER);
    
    // 在半透明黑底與過關文字之間，繪製並更新煙火粒子
    if (gameWon) {
      for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        particles[i].show();
        if (particles[i].alpha <= 0) {
          particles.splice(i, 1); // 粒子完全透明後將其從陣列移除
        }
      }
    }

    if (gameWon) {
      fill(255, 100, 100);
      text("🎉 恭喜過關！", width / 2, height / 2 - 20);
      textSize(24);
      fill(255);
      text(`剩餘時間: ${timer} 秒`, width / 2, height / 2 + 30);
    } else {
      text("💥 遊戲結束!", width / 2, height / 2 - 20);
      textSize(24);
      fill(200, 255, 200);
      text("時間到了，你沒有找到目標...", width / 2, height / 2 + 30);
    }
    
    textSize(20);
    fill(0, 255, 0);
    text("- 點擊畫面任意處重新開始 -", width / 2, height / 2 + 80);
  }
}

// 初始化/重置遊戲狀態
function resetGame() {
  timer = 30;
  gameOver = false;
  gameWon = false;
  frameCount = 0;
  shakeTime = 0;
  particles = [];
  generateCells();
}

// 產生地雷格子陣列
function generateCells() {
  cells = [];
  cols = floor(width / gridSpacing);
  rows = floor(height / gridSpacing);
  maxDist = dist(0, 0, cols, rows); // 一次性計算整個畫布的對角線距離

  // 隨機決定目標位置 (避開最上方的 UI 區域，即 row 0 和 1)
  targetCol = floor(random(cols));
  targetRow = floor(random(2, rows));

  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      let isTarget = (i === targetCol && j === targetRow);
      
      // 優化：預先計算每個格子與目標的距離及對應的顏色、圓圈大小
      let d = dist(i, j, targetCol, targetRow);
      let amt = constrain(map(d, 0, maxDist / 1.5, 0, 1), 0, 1);
      let cellColor = lerpColor(color(255, 0, 0), color(0, 0, 255), amt);
      let hoverSize = lerp(gridSpacing * 0.9, gridSpacing * 0.2, amt);
      
      cells.push({
        col: i,
        row: j,
        x: i * gridSpacing,
        y: j * gridSpacing,
        isTarget: isTarget,
        revealed: false,
        color: cellColor,       // 將算好的顏色存進物件
        hoverSize: hoverSize    // 將算好的圓形大小存進物件
      });
    }
  }
}

// 畫出畫面上所有的格子
function drawCells() {
  // 計算目前滑鼠停留在哪一個格子
  let hoverCol = floor(mouseX / gridSpacing);
  let hoverRow = floor(mouseY / gridSpacing);

  for (let c of cells) {
    // 如果格子被點開，或者是遊戲結束時的目標點，就顯示顏色
    if (c.revealed || (gameOver && c.isTarget)) {
      fill(c.color); // 直接讀取預先計算好的顏色
    } else {
      fill(0); // 未翻開為黑色
    }
    
    stroke(50); // 保留格線方便辨識
    strokeWeight(1);
    rect(c.x, c.y, gridSpacing, gridSpacing);

    // 當滑鼠滑過、格子未翻開且遊戲進行中時，顯示雷達圓圈提示
    if (c.col === hoverCol && c.row === hoverRow && !c.revealed && !gameOver) {
      fill(c.color); // 同樣直接讀取
      noStroke();
      circle(c.x + gridSpacing / 2, c.y + gridSpacing / 2, c.hoverSize); // 直接讀取圓形大小
    }
  }
}

// 滑鼠點擊事件處理
function mousePressed() {
  if (gameOver) {
    resetGame();
  } else {
    // 計算點擊在哪一格
    let clickedCol = floor(mouseX / gridSpacing);
    let clickedRow = floor(mouseY / gridSpacing);
    
    // 優化：確保點擊在網格內，並透過 O(1) 陣列索引直接找到對應的格子
    if (clickedCol >= 0 && clickedCol < cols && clickedRow >= 0 && clickedRow < rows) {
      let index = clickedCol * rows + clickedRow;
      let clickedCell = cells[index];
      
      // 確定該格尚未翻開
      if (clickedCell && !clickedCell.revealed) {
        clickedCell.revealed = true;
        
        if (clickedCell.isTarget) {
          gameWon = true;  // 點中目標，直接過關！
          gameOver = true;
          
          for (let i = 0; i < 100; i++) {
            particles.push(new Particle(clickedCell.x + gridSpacing / 2, clickedCell.y + gridSpacing / 2));
          }
        } else {
          // 點錯的懲罰：扣除 1 秒並觸發螢幕震動
          timer = max(0, timer - 1);
          shakeTime = 15; 
        }
      }
    }
  }
}

// 煙火粒子類別
class Particle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    // 隨機往四面八方發射 (使用角度與速度轉換)
    let angle = random(TWO_PI);
    let speed = random(2, 10);
    this.vx = cos(angle) * speed;
    this.vy = sin(angle) * speed;
    this.alpha = 255;
    this.c = color(random(50, 255), random(50, 255), random(50, 255)); // 產生五顏六色的彩帶色彩
    this.size = random(3, 8);
  }
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.15; // 加上微弱的重力往下掉落
    this.alpha -= 3; // 隨著時間淡出
  }
  show() {
    noStroke();
    // 運用原色但動態改變透明度來達到淡出視覺效果
    fill(red(this.c), green(this.c), blue(this.c), this.alpha);
    circle(this.x, this.y, this.size);
  }
}
