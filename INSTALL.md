# Install Earshot Seating Planner

Earshot runs in your browser, with no account and no AI key; your guest list never leaves your computer. There is no hosted version yet, so for now you start it on your own computer. Its seating engine is written in Rust, so the first setup has a few more steps than most apps and takes about half an hour. (If you would rather not do it yourself, open an AI agent such as Claude Code or Codex in the downloaded folder and ask it to follow this guide for you.)

## 1. Install Node.js

Go to [nodejs.org](https://nodejs.org), download the version marked **LTS** and run the installer, accepting the defaults.

## 2. Install Rust and its helper tools

1. Go to [rustup.rs](https://rustup.rs) and follow the instructions there for your system (on Windows it downloads an installer; on a Mac it gives you one line to paste into the terminal).
2. Open a new terminal. On a Mac: press Cmd+Space, type *Terminal*, press Enter. On Windows: press the Windows key, type *PowerShell*, press Enter.
3. Run these two commands, one at a time (the second takes a few minutes):

```bash
rustup target add wasm32-unknown-unknown
cargo install wasm-pack
```

## 3. Download Earshot

Open [github.com/rasmusgiotasandersson/earshot-seating-planner](https://github.com/rasmusgiotasandersson/earshot-seating-planner), choose the green **Code** button, then **Download ZIP**, and unzip it. You get a folder called `earshot-seating-planner-main`.

## 4. Start it

In the terminal, type `cd ` (with a space after it), drag the `earshot-seating-planner-main` folder into the window and press Enter. Then run:

```bash
cd web
npm install
npm run dev
```

The terminal prints an address like `http://localhost:5173`. Open it in Chrome, Edge or Safari. The first start builds the seating engine and takes a minute. To use Earshot again later, repeat the `cd` lines and `npm run dev`.

Your events are stored in that browser on that computer, so use the same browser each time.

## If something goes wrong

- *"command not found"* for `npm`, `rustup` or `cargo`: close the terminal, open a new one, and try again.
- The page does not load: check the terminal for an error, and that you opened the exact address it printed.

If you are stuck, [open an issue](https://github.com/rasmusgiotasandersson/earshot-seating-planner/issues) and say which step.
