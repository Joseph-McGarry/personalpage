Personal portfolio page made using TypeScript, Next.js and TailwindCSS to showcase what I have built. Enjoy. 


ABSTRACTIFY:

Abstract art creator based on the mathematical concept of Random Walk.

    Instructions:

    - Shape: allows user to choose which shape they would like to generate on the screen.
    - Line Width: allows user to choose the size of the shape.
    - Movement Distance: allows user to change how far apart the shapes are generated from the previous shape.
    - Speed: allows user to choose the speed in which shapes appear on the screen.
    - Angle:
        * Right: will only choose a cardinal direction (North, East, South or West) in which the shapes will be generated.
        * Random: chooses any degree between 0 and 359 degrees for the shapes to move.
    - Background Color: allows the user to change the color of the canvas.

    - Start Button: starts the generation of shapes.
    - Stop Button: stops the generation of shapes.
    - Clear Button: clears the canvas.
    - Download Button: downloads the canvas as a .png file.


TESSELLATOR

Pattern creator based on the concept of tessellations.

    Instructions:

    - Select Color: allows user to select the color of the blocks in the Main grid. 
    - Change All Same Color: allows user to change multiple blocks on the Main grid of the same color with one click.
    - Grid Size: allows user to change the size of the grid from a 2x2 up to a 10x10.
    - Select Mode:
        * Draw: allows user interactivity with the Main grid.
        * Rotate Tess Box: allows user rotate an individual box on the Tessellation grid.
        * Rotate Tess Column: allows user rotate an individual column on the Tessellation grid.
        * Rotate Tess Row: allows user rotate an individual row on the Tessellation grid.

    - Clear Button: clears both grids.
    - Download Button: downloads the Tessellation grid as a .png file.
    - Reset Button: resets the orientation of all boxes in the Tessellation grid to their original positions.     

SOUPFELD

Seinfeld-themed random soup generator. Pick your modes, get a soup named after a Seinfeld character, and have an LLM write a recipe for it.

    Instructions:

    - Seafood / Veggie: swap the meat for seafood or a vegetarian protein (only one can be on at a time).
    - Bizarro: up to three ingredients from every category, on a checkered background.
    - Make me a soup: generates a new soup.
    - Get the recipe: asks the server for a recipe for the current soup.
    - Copy / Download: copy the recipe, or save it as a .txt file.
    - Theme music: turns the theme on or off while the recipe cooks.

    Setup:

    - Copy personalpage/.env.example to personalpage/.env.local and set OPENAI_API_KEY (and OPENAI_MODEL to override the default).
    - On Vercel, add the same variables under Project Settings > Environment Variables. Never use a NEXT_PUBLIC_ prefix for the key.
    - Set a monthly budget on the OpenAI project. The in-app rate limits live in memory per server instance, so they slow abuse but don't guarantee a spending cap.

    How the key is protected (app/api/recipe):

    - The browser only ever calls /api/recipe; the key is read on the server and never sent to the client.
    - Requests from other sites are rejected (Origin / Sec-Fetch-Site checks).
    - Rate limits: 4 per minute and 25 per day per visitor, 400 per day overall.
    - Only soups the generator could have produced are accepted, so the endpoint can't be used as a general-purpose chatbot or prompt-injected.
    - Body size, content type, and upstream timeout are all bounded, and errors never echo upstream details.


TESTS

    cd personalpage
    npm test               # run the suite
    npm run test:coverage  # run with coverage; fails under 90% statements, branches, functions, or lines
