const gameCanvas = document.getElementById("gameCanvas");
const ctx = gameCanvas.getContext("2d");

const gridSize = 20;
let snake = [{ x: 10, y: 10 }];
let food = {};
let dx = 0;
let dy = 0;
let score = 0;
let changingDirection = false;
let gameEnded = false;

function main() {
    if (gameEnded) {
        ctx.fillStyle = 'white';
        ctx.font = '50px sans-serif';
        ctx.fillText('Game Over!', gameCanvas.width / 6.5, gameCanvas.height / 2);
        return;
    }

    setTimeout(function onTick() {
        changingDirection = false;
        clearCanvas();
        drawFood();
        moveSnake();
        drawSnake();
        main();
    }, 100);
}

function clearCanvas() {
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
}

function drawSnake() {
    snake.forEach(drawSnakePart);
}

function drawSnakePart(snakePart) {
    ctx.fillStyle = 'lightgreen';
    ctx.strokeStyle = 'darkgreen';
    ctx.fillRect(snakePart.x * gridSize, snakePart.y * gridSize, gridSize, gridSize);
    ctx.strokeRect(snakePart.x * gridSize, snakePart.y * gridSize, gridSize, gridSize);
}

function drawFood() {
    ctx.fillStyle = 'red';
    ctx.strokeStyle = 'darkred';
    ctx.fillRect(food.x * gridSize, food.y * gridSize, gridSize, gridSize);
    ctx.strokeRect(food.x * gridSize, food.y * gridSize, gridSize, gridSize);
}

function moveSnake() {
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };
    snake.unshift(head);

    const hasEatenFood = snake[0].x === food.x && snake[0].y === food.y;
    if (hasEatenFood) {
        score += 10;
        genFood();
    } else {
        snake.pop();
    }

    checkCollision();
}

function checkCollision() {
    for (let i = 4; i < snake.length; i++) {
        if (snake[i].x === snake[0].x && snake[i].y === snake[0].y) {
            gameEnded = true;
            return;
        }
    }

    const hitLeftWall = snake[0].x < 0;
    const hitRightWall = snake[0].x > (gameCanvas.width / gridSize) - 1;
    const hitTopWall = snake[0].y < 0;
    const hitBottomWall = snake[0].y > (gameCanvas.height / gridSize) - 1;

    if (hitLeftWall || hitRightWall || hitTopWall || hitBottomWall) {
        gameEnded = true;
    }
}

function randomTen(min, max) {
    return Math.round((Math.random() * (max - min) + min) / gridSize) * gridSize;
}

function genFood() {
    food.x = Math.floor(Math.random() * (gameCanvas.width / gridSize));
    food.y = Math.floor(Math.random() * (gameCanvas.height / gridSize));
    snake.forEach(function isFoodOnSnake(part) {
        const foodIsOnSnake = part.x == food.x && part.y == food.y;
        if (foodIsOnSnake) {
            genFood();
        }
    });
}

function changeDirection(event) {
    const LEFT_KEY = 37;
    const RIGHT_KEY = 39;
    const UP_KEY = 38;
    const DOWN_KEY = 40;

    if (changingDirection) return;
    changingDirection = true;

    const keyPressed = event.keyCode;
    const goingUp = dy === -1;
    const goingDown = dy === 1;
    const goingRight = dx === 1;
    const goingLeft = dx === -1;

    if (keyPressed === LEFT_KEY && !goingRight) {
        dx = -1;
        dy = 0;
    }
    if (keyPressed === UP_KEY && !goingDown) {
        dx = 0;
        dy = -1;
    }
    if (keyPressed === RIGHT_KEY && !goingLeft) {
        dx = 1;
        dy = 0;
    }
    if (keyPressed === DOWN_KEY && !goingUp) {
        dx = 0;
        dy = 1;
    }
}

document.addEventListener("keydown", changeDirection);
genFood();
main();
