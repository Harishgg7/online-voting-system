# Decentralized Online Voting System

A full-stack prototype that connects a web-based voting interface to vote tallying with Ethereum smart contracts.

## Project structure

| Folder | Purpose |
| --- | --- |
| [`frontend/`](frontend/) | React and Vite interface for the voting app. |
| [`backend/`](backend/) | FastAPI service with routes for authentication, parties, votes, and the dashboard. |
| [`blockchain/`](blockchain/) | Solidity contracts for the blockchain voting layer. |
| [`migrations/`](migrations/) | Truffle migration scripts for contract deployment. |

## How the layers fit together

The React frontend is the user-facing layer. FastAPI handles application requests and connects to the blockchain service. The Solidity contracts handle vote tallying. The main integration challenge was getting those three layers to work together and tracing issues across their boundaries.

## Reviewer walkthrough

- Start with [`frontend/`](frontend/) for the React UI and [`frontend/package.json`](frontend/package.json) for its scripts.
- Open [`backend/main.py`](backend/main.py) to see how the FastAPI app wires up authentication, parties, votes, and the dashboard.
- See [`blockchain/`](blockchain/) and [`migrations/`](migrations/) for the contracts and Truffle deployment scripts.

## Local frontend preview

From the repository root, with Node.js and npm installed:

```sh
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite. This starts the frontend only. A complete voting demo also needs the FastAPI service, its database, and a configured Ethereum development network with deployed contracts. The backend dependency file is currently empty, so this is not an end-to-end setup guide.

## Scope

This is a prototype, not a production election system.
