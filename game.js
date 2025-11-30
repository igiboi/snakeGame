/*
  ====================================
  SNAKE GAME - JAVASCRIPT LOGIC
  ====================================

  This file contains all the game logic for our Nokia Snake game.
  We'll build it section by section:
  1. Setup and configuration
  2. Getting the canvas and drawing context
  3. Game state variables
  4. Initialization
  5. Game loop
  6. Movement and collision detection
  7. Rendering (drawing)
  8. Input handling
*/

// ====================================
// 1. SETUP AND CONFIGURATION
// ====================================

/*
  Constants - values that never change
  We use UPPERCASE naming convention for constants
*/

const GRID_SIZE = 20;
/*
  Our game board is 20x20 cells
  Why 20?
  - Our canvas is 400x400 pixels
  - 400 ÷ 20 = 20 pixels per cell
  - Makes the math easy and looks good
*/

const CELL_SIZE = 400 / GRID_SIZE;
/*
  Each cell is 20x20 pixels
  We calculate this instead of hardcoding because:
  - If we change GRID_SIZE or canvas size, this auto-updates
  - Keeps our code flexible and maintainable
*/

const GAME_SPEED = 100;
/*
  Game updates every 100 milliseconds (0.1 seconds)
  Lower number = faster game
  Higher number = slower game
  100ms is a good speed - not too fast, not too slow
*/

// ====================================
// 2. GETTING THE CANVAS CONTEXT
// ====================================

const canvas = document.getElementById('gameCanvas');
/*
  Finds our canvas element from the HTML
  document.getElementById() searches the entire page for an element with this ID
  Returns the canvas element so we can work with it
*/

const ctx = canvas.getContext('2d');
/*
  Gets the "2d rendering context" - this is our drawing tool!

  Think of it like this:
  - canvas = the paper
  - ctx (context) = the paintbrush

  We use ctx to draw shapes, lines, colors, etc.
  '2d' means we're doing 2D graphics (there's also '3d' for WebGL)
*/

const scoreElement = document.getElementById('score');
const gameOverElement = document.getElementById('gameOver');
/*
  Getting references to HTML elements we'll update:
  - scoreElement: we'll change its text when score increases
  - gameOverElement: we'll show/hide this when game ends/restarts
*/

// ====================================
// 3. GAME STATE VARIABLES
// ====================================

/*
  These variables track the current state of our game
  They change as the game runs
*/

let snake;
/*
  The snake as an array of objects
  Each object has {x, y} coordinates
  Example: [{x: 10, y: 10}, {x: 9, y: 10}, {x: 8, y: 10}]

  Index 0 = head (front of snake)
  Last index = tail (back of snake)

  Why an array?
  - Easy to add segments (when eating food)
  - Easy to remove tail (for movement)
  - Order matters (head to tail)
*/

let direction;
/*
  Current direction the snake is moving
  Will be one of: 'RIGHT', 'LEFT', 'UP', 'DOWN'
  We use strings because they're readable and easy to debug
*/

let nextDirection;
/*
  The next direction to move

  Why separate from direction?
  - Prevents the player from reversing into themselves
  - If moving right and player quickly presses left then up,
    without this, the snake might go backwards and hit itself
  - We only update direction once per game tick
*/

let food;
/*
  Food position as an object: {x, y}
  Example: {x: 15, y: 7}
  Random position on the grid
*/

let score;
/*
  Player's current score
  Increases by 1 each time snake eats food
*/

let gameRunning;
/*
  Boolean (true/false) - is the game currently running?
  - true = game is active, snake is moving
  - false = game is paused or over

  Prevents the game loop from running when game is stopped
*/

let gameLoop;
/*
  Stores the interval ID from setInterval()

  Why do we need this?
  - setInterval returns an ID number
  - We use this ID to stop the interval with clearInterval()
  - Like a remote control - we need it to turn off the TV
*/

// ====================================
// 4. INITIALIZATION FUNCTION
// ====================================

function initGame() {
    /*
      This function sets up a new game
      Called when:
      - Page first loads
      - Player presses space to restart after game over
    */

    // Create the initial snake - 3 segments long, in the middle of the grid
    snake = [
        { x: 10, y: 10 },  // Head
        { x: 9, y: 10 },   // Body segment 1
        { x: 8, y: 10 }    // Tail
    ];
    /*
      Why start at position 10, 10?
      - Middle of our 20x20 grid (roughly)
      - Gives player room to move in any direction

      Why horizontal (same y, different x)?
      - Snake starts moving right
      - Looks natural
    */

    direction = 'RIGHT';
    nextDirection = 'RIGHT';
    /*
      Start moving right
      Classic Snake game convention
    */

    score = 0;
    scoreElement.textContent = score;
    /*
      Reset score to 0
      Update the HTML to show 0
      textContent changes the text inside the element
    */

    gameOverElement.classList.add('hidden');
    /*
      Hide the game over message
      classList.add() adds a CSS class
      The 'hidden' class has display: none in our CSS
    */

    spawnFood();
    /*
      Create the first food item
      We'll write this function later
    */

    gameRunning = true;
    /*
      Mark game as running
      Allows the game loop to process updates
    */
}

// ====================================
// 5. GAME LOOP - THE HEARTBEAT
// ====================================

function startGameLoop() {
    /*
      Starts the main game loop
      This is called once when the game begins
    */

    if (gameLoop) {
        clearInterval(gameLoop);
        /*
          If a game loop is already running, stop it
          Prevents multiple loops running at once
          Like making sure the old timer stops before starting a new one
        */
    }

    gameLoop = setInterval(() => {
        /*
          setInterval runs a function repeatedly at a fixed time interval

          Syntax: setInterval(function, milliseconds)
          - First parameter: the function to run (we use an arrow function)
          - Second parameter: how often to run it (GAME_SPEED = 100ms)

          Returns: an ID number we store in gameLoop

          Arrow function () => {} is shorthand for function() {}
        */

        if (gameRunning) {
            /*
              Only update and draw if game is running
              If game is paused or over, this prevents updates
            */

            update();
            /*
              Update game state:
              - Move snake
              - Check collisions
              - Handle eating food
            */

            draw();
            /*
              Draw everything on the canvas:
              - Clear old frame
              - Draw snake
              - Draw food
            */
        }
    }, GAME_SPEED);
    /*
      Every 100ms (GAME_SPEED), this runs update() then draw()
      This creates smooth animation
      10 times per second = smooth but not too fast
    */
}

// ====================================
// 6. UPDATE FUNCTION - GAME LOGIC
// ====================================

function update() {
    /*
      This is where the game "thinks"
      Updates all game state before drawing
    */

    // Step 1: Update direction
    direction = nextDirection;
    /*
      Apply the queued direction change
      This prevents double-direction changes in one frame
      Example: player presses left then up really fast
      - Only the first direction change happens per frame
      - Prevents snake from going backwards into itself
    */

    // Step 2: Calculate new head position
    const head = { x: snake[0].x, y: snake[0].y };
    /*
      Get current head position
      snake[0] is the first element (head)
      We create a copy using { x: ..., y: ... }

      Why a copy?
      - We're about to modify it
      - Don't want to change the original head yet
      - We'll add this as a new head segment
    */

    // Step 3: Move the head based on direction
    switch (direction) {
        case 'RIGHT':
            head.x += 1;
            // Move one cell to the right
            break;
        case 'LEFT':
            head.x -= 1;
            // Move one cell to the left
            break;
        case 'UP':
            head.y -= 1;
            // Move one cell up (y decreases going up)
            break;
        case 'DOWN':
            head.y += 1;
            // Move one cell down
            break;
    }
    /*
      switch statement is like multiple if/else
      Cleaner when checking one variable against many values

      Why += 1 and not += CELL_SIZE?
      - We're working in GRID coordinates (0-19), not pixels
      - Each step moves ONE CELL, not one pixel
      - When we draw, we'll multiply by CELL_SIZE to convert to pixels
    */

    // Step 4: Check wall collision
    if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        /*
          Checking if snake hit the wall:
          - head.x < 0: went off left edge
          - head.x >= GRID_SIZE: went off right edge (>= 20)
          - head.y < 0: went off top edge
          - head.y >= GRID_SIZE: went off bottom edge

          Why >= and not >?
          - Grid is 0 to 19 (GRID_SIZE is 20)
          - Valid positions: 0, 1, 2, ... 19
          - Position 20 or higher is out of bounds
        */

        endGame();
        return;
        /*
          end the game and exit this function
          return stops the function from continuing
          No point updating if game is over
        */
    }

    // Step 5: Check self-collision
    for (let i = 0; i < snake.length; i++) {
        /*
          Loop through every segment of the snake
          i is the index: 0, 1, 2, 3, ...
          snake.length is the number of segments
        */

        if (head.x === snake[i].x && head.y === snake[i].y) {
            /*
              If new head position matches any existing segment:
              - Snake ran into itself!
              - Game over

              Why does this work?
              - We haven't added the new head yet
              - So if the new position matches any current segment,
                it means we're about to collide with our own body
            */

            endGame();
            return;
        }
    }

    // Step 6: Add new head to the front of the snake
    snake.unshift(head);
    /*
      unshift() adds an element to the BEGINNING of an array

      Before: snake = [{x:10,y:10}, {x:9,y:10}, {x:8,y:10}]
      After:  snake = [{x:11,y:10}, {x:10,y:10}, {x:9,y:10}, {x:8,y:10}]

      Why unshift?
      - Head is always at index 0
      - This pushes all other segments back
      - Makes the snake longer by 1
    */

    // Step 7: Check if snake ate food
    if (head.x === food.x && head.y === food.y) {
        /*
          If the new head position matches the food position:
          - Snake ate the food!
          - Increase score
          - Spawn new food
          - DON'T remove the tail (snake grows)
        */

        score += 1;
        scoreElement.textContent = score;
        /*
          Increase score by 1
          Update the HTML to show new score
        */

        spawnFood();
        /*
          Create new food at a random position
        */

        // DON'T remove tail - snake grows!
        /*
          Normally we remove the tail to move the snake
          But when eating food, we skip that step
          This makes the snake 1 segment longer
        */

    } else {
        // Step 8: Remove tail (normal movement, no food eaten)
        snake.pop();
        /*
          pop() removes the LAST element from an array

          Why?
          - We added a new head (unshift)
          - Remove the tail (pop)
          - Snake moves forward without growing

          Before: [{x:11,y:10}, {x:10,y:10}, {x:9,y:10}, {x:8,y:10}]
          After:  [{x:11,y:10}, {x:10,y:10}, {x:9,y:10}]

          Same length, but moved one position
        */
    }
}

// ====================================
// 7. DRAWING FUNCTION - RENDERING
// ====================================

function draw() {
    /*
      This function draws everything on the canvas
      Called after update() every frame
    */

    // Step 1: Clear the entire canvas
    ctx.fillStyle = '#7a9b57';
    /*
      Set the fill color (like choosing a paint color)
      This is our Nokia screen background color

      ctx.fillStyle sets the color for all future fill operations
      until we change it again
    */

    ctx.fillRect(0, 0, canvas.width, canvas.height);
    /*
      fillRect draws a filled rectangle

      Syntax: fillRect(x, y, width, height)
      - x: 0 (start at left edge)
      - y: 0 (start at top edge)
      - width: canvas.width (400 pixels)
      - height: canvas.height (400 pixels)

      This fills the entire canvas with our background color
      Like erasing the old frame before drawing the new one
    */

    // Step 2: Draw the snake
    ctx.fillStyle = '#43523d';
    /*
      Dark green color for the snake
      Looks like "on" pixels on the Nokia screen
    */

    for (let i = 0; i < snake.length; i++) {
        /*
          Loop through each segment of the snake
        */

        const segment = snake[i];
        /*
          Get the current segment
          segment is an object: {x: 10, y: 10}
        */

        ctx.fillRect(
            segment.x * CELL_SIZE,
            segment.y * CELL_SIZE,
            CELL_SIZE,
            CELL_SIZE
        );
        /*
          Draw a rectangle for this segment

          Why multiply by CELL_SIZE?
          - segment.x and segment.y are in GRID coordinates (0-19)
          - Canvas uses PIXEL coordinates (0-399)
          - segment.x * CELL_SIZE converts grid to pixels
          - Example: grid position 10 = pixel position 10 * 20 = 200

          CELL_SIZE, CELL_SIZE = width and height of the square
          Each segment is one cell (20x20 pixels)
        */
    }

    // Step 3: Draw the food
    ctx.fillStyle = '#9bc700';
    /*
      Bright Nokia green for food
      Makes it stand out from the snake
    */

    ctx.fillRect(
        food.x * CELL_SIZE,
        food.y * CELL_SIZE,
        CELL_SIZE,
        CELL_SIZE
    );
    /*
      Draw the food as a square
      Same logic as drawing snake segments
      Convert grid coordinates to pixels
    */

    // Optional: Draw a border around each snake segment for clarity
    ctx.strokeStyle = '#7a9b57';
    /*
      Set the stroke (outline) color
      Same as background - creates a subtle separation between segments
    */

    for (let i = 0; i < snake.length; i++) {
        const segment = snake[i];
        ctx.strokeRect(
            segment.x * CELL_SIZE,
            segment.y * CELL_SIZE,
            CELL_SIZE,
            CELL_SIZE
        );
        /*
          strokeRect draws just the OUTLINE of a rectangle
          This creates a subtle grid effect on the snake
          Makes individual segments visible
        */
    }
}

// ====================================
// 8. UTILITY FUNCTIONS
// ====================================

function spawnFood() {
    /*
      Creates food at a random position
      Makes sure food doesn't spawn on the snake
    */

    let newFood;
    let foodOnSnake;

    do {
        /*
          do...while loop:
          - Runs the code inside at least once
          - Then checks the condition
          - If condition is true, runs again
          - Keeps looping until condition is false

          We use this to keep generating positions until we find
          one that's not on the snake
        */

        foodOnSnake = false;
        /*
          Assume food is not on snake
          We'll check and set to true if it is
        */

        newFood = {
            x: Math.floor(Math.random() * GRID_SIZE),
            y: Math.floor(Math.random() * GRID_SIZE)
        };
        /*
          Generate random x and y coordinates

          Math.random():
          - Returns a random decimal between 0 and 1
          - Example: 0.7284958374

          Math.random() * GRID_SIZE:
          - Multiplies by 20
          - Result: 0 to 19.999...
          - Example: 0.7284958374 * 20 = 14.569...

          Math.floor():
          - Rounds DOWN to nearest integer
          - Example: Math.floor(14.569) = 14

          Result: random integer from 0 to 19
        */

        for (let i = 0; i < snake.length; i++) {
            if (newFood.x === snake[i].x && newFood.y === snake[i].y) {
                foodOnSnake = true;
                break;
                /*
                  If food position matches any snake segment:
                  - Set foodOnSnake to true
                  - break exits the loop early (no need to check more)
                */
            }
        }

    } while (foodOnSnake);
    /*
      If foodOnSnake is true, loop again and generate a new position
      Keeps looping until we find a position not on the snake
    */

    food = newFood;
    /*
      Set the global food variable to our new position
    */
}

function endGame() {
    /*
      Called when snake hits wall or itself
      Stops the game and shows game over message
    */

    gameRunning = false;
    /*
      Stop the game loop from processing updates
      The setInterval still runs, but the if(gameRunning) check fails
    */

    gameOverElement.classList.remove('hidden');
    /*
      Remove the 'hidden' class from the game over div
      This makes it visible (remember: hidden class has display: none)
    */
}

// ====================================
// 9. INPUT HANDLING - KEYBOARD CONTROLS
// ====================================

document.addEventListener('keydown', (event) => {
    /*
      addEventListener listens for events (things that happen)

      'keydown' = when any key is pressed

      event => { ... } is an arrow function
      - event is an object containing info about the key press
      - event.key tells us which key was pressed

      This runs every time a key is pressed
    */

    if (event.key === ' ' || event.key === 'Spacebar') {
        /*
          If spacebar is pressed:
          - Start new game if game is over
          - Restart if game is running

          Why check two values?
          - Different browsers use different key names for space
          - event.key === ' ' (modern browsers)
          - event.key === 'Spacebar' (older browsers)
        */

        event.preventDefault();
        /*
          Prevents default spacebar behavior (page scrolling)
          We want space to control the game, not scroll the page
        */

        initGame();
        startGameLoop();
        /*
          Initialize a new game and start the loop
          Works for both starting and restarting
        */

        return;
        /*
          Exit the function, don't check arrow keys
        */
    }

    // Only process arrow keys if game is running
    if (!gameRunning) return;
    /*
      If game is not running, ignore arrow keys
      ! means "not" - so !gameRunning means "not running"
      return exits the function early
    */

    // Arrow key controls
    if (event.key === 'ArrowUp' && direction !== 'DOWN') {
        nextDirection = 'UP';
        /*
          If up arrow pressed AND not currently moving down:
          - Set next direction to UP

          Why check direction !== 'DOWN'?
          - Can't go backwards into yourself
          - If moving down, pressing up would make snake reverse
          - This would instantly collide with your own body
          - So we prevent opposite directions
        */
    }
    else if (event.key === 'ArrowDown' && direction !== 'UP') {
        nextDirection = 'DOWN';
    }
    else if (event.key === 'ArrowLeft' && direction !== 'RIGHT') {
        nextDirection = 'LEFT';
    }
    else if (event.key === 'ArrowRight' && direction !== 'LEFT') {
        nextDirection = 'RIGHT';
    }
    /*
      Same logic for all four directions
      Always check that we're not going opposite to current direction
    */
});

// ====================================
// 10. START THE GAME
// ====================================

/*
  When the page loads, this code runs automatically
  Sets up the game but doesn't start it until player presses space
*/

initGame();
/*
  Set up initial game state
  Creates snake, places food, sets score to 0
*/

draw();
/*
  Draw the initial frame
  Shows the starting position before game begins
  Player can see the snake and food before pressing space
*/

/*
  Note: We DON'T call startGameLoop() here
  Game only starts when player presses space
  This gives them time to get ready
*/
