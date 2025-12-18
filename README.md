# NovaCrust - Wallet Management System

A NestJS-based wallet management system with support for multi-currency assets, transfers, and double-entry ledger accounting. All monetary values are stored in cents for precision and exposed in dollars via the API.

---

## Table of Contents

- [Features](#features)
- [Prerequisites](#prerequisites)
- [Setup Instructions](#setup-instructions)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Currency Storage](#currency-storage)
- [Key Assumptions](#key-assumptions)
- [Project Structure](#project-structure)
- [API Endpoints](#api-endpoints)
- [Testing](#testing)

---

## Features

- ✅ **Wallet Management**: Create and manage multi-currency wallet assets
- ✅ **Fund Wallets**: Deposit funds into wallet assets
- ✅ **Transfer Funds**: Transfer between wallet assets with validation
- ✅ **Double-Entry Ledger**: Complete transaction history with debit/credit entries
- ✅ **Cents-Based Storage**: All balances stored as integers (cents) to avoid floating-point precision issues
- ✅ **Dollar-Based API**: Users interact with amounts in dollars, converted internally
- ✅ **Idempotency Support**: Prevent duplicate transactions using idempotency keys
- ✅ **Activity Controls**: Enable/disable deposits and withdrawals per asset
- ✅ **Input Validation**: Request validation with class-validator
- ✅ **Swagger/OpenAPI**: Interactive API documentation

---

## Prerequisites

- **Node.js** (v18.x or higher)
- **npm** (v9.x or higher)

Check your versions:


## Setup Instructions

### 1. Clone  the Repository

```bash
git clone <repository-url>


### 2. Install Dependencies

```bash
npm install
```


---

## Running the Application

### Development Mode (with hot-reload)

```bash
npm run start:dev
```

The server will start on **http://localhost:3000** 


## API Documentation


**🔗 http://localhost:3000/api**

## Currency Storage

**⚠️ Important: Cents vs Dollars**

This application uses a **cents-based storage system** to prevent floating-point precision errors in financial calculations.


## Key Assumptions




###  **Same-Currency Transfers Only**
   - Can only transfer between assets with the same symbol (e.g., USD → USD)

###  **No Authentication/Authorization**

###  **No External provider API call**
  
###  **Idempotency Key Lifetime**
   - Idempotency keys are stored forever (in memory)
   - In production, implement TTL (time-to-live) for idempotency keys


## Project Structure

```
novacrust/
├── src/
│   ├── main.ts                          # Application entry point
│   ├── app.module.ts                    # Root module
│   ├── app.controller.ts                # Root controller
│   ├── app.service.ts                   # Root service
│   └── modules/
│       
│       └── wallet/                      # Wallet management module
│           ├── wallet.module.ts
│           ├── wallet.controller.ts
│           ├── wallet.service.ts
│           ├── wallet.service.spec.ts   # Unit tests
│           ├── dto/
│           │   ├── create-wallet.dto.ts
│           │   ├── fund-wallet.dto.ts
│           │   ├── transfer-funds.dto.ts
│           │   └── wallet-details.dto.ts
│           ├── entities/
│           │   ├── asset.entity.ts
│           │   ├── transaction.entity.ts
│           │   └── ledger.entity.ts
│           ├── enums/
│           │   └── wallet.enums.ts
│           ├── repositories/
│           │   ├── asset.repository.ts
│           │   ├── transaction.repository.ts
│           │   ├── ledger.repository.ts
│           │   └── wallet.repository.ts
│           └── utils/
│               └── currency.utils.ts    # Cents/dollars conversion
├── package.json
├── tsconfig.json
├── nest-cli.json
├── README.md                           # Project documentation


---

## API Endpoints

The application runs on `http://localhost:3000`

### Wallet Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/wallet` | Create a new wallet asset |
| `POST` | `/wallet/fund` | Fund a wallet with money |
| `POST` | `/wallet/transfer` | Transfer funds between wallets |
| `GET` | `/wallet/:assetId/details` | Get wallet details and balance |
| `GET` | `/wallet/:assetId/balances` | Get current balances |
| `GET` | `/wallet/:assetId/transactions` | Get transaction history |
| `GET` | `/wallet/:assetId/ledger-history` | Get ledger entries |
| `GET` | `/wallet/user/:userId/assets` | Get all assets for a user |



## Example Usage

### 1. Create a Wallet Asset

```bash
curl -X POST http://localhost:3000/wallet \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user-123",
    "symbol": "USD",
    "name": "My USD Wallet"
  }'
```

### 2. Fund the Wallet

```bash
curl -X POST http://localhost:3000/wallet/fund \
  -H "Content-Type: application/json" \
  -d '{
    "assetId": "550e8400-e29b-41d4-a716-446655440000",
    "amount": 100.50,
    "description": "Initial deposit"
  }'
```

### 3. Check Balance

```bash
curl http://localhost:3000/wallet/550e8400-e29b-41d4-a716-446655440000/details
```

### 4. Transfer Funds

```bash
curl -X POST http://localhost:3000/wallet/transfer \
  -H "Content-Type: application/json" \
  -d '{
    "fromAssetId": "550e8400-e29b-41d4-a716-446655440000",
    "toAssetId": "660e9500-f39c-52e5-b827-557766551111",
    "amount": 50.25,
    "description": "Payment for services"
  }'
```


