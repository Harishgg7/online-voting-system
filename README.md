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

## Scope

This is a prototype, not a production election system.
