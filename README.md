# [AridGuard](https://aridguard.replit.app)

## Project Overview

AridGuard is a decentralized parametric drought insurance application. It provides deterministic, automated protection for farmers against severe drought conditions. By leveraging the Chainlink Runtime Environment (CRE), AridGuard continuously monitors off-chain weather conditions (specifically rainfall) and automatically triggers on-chain smart contract payouts when rainfall drops below a critical threshold. This eliminates the need for manual claims processing and ensures instant, transparent payouts.

## CRE Integration

The following files are essential to the CRE implementation in this repository:

*   **[cre/main.ts](./cre/main.ts)**
    *   **Description:** The core CRE workflow script. It uses the `@chainlink/cre-sdk` to define a `CronCapability` trigger. It utilizes the `HTTPClient` capability to fetch off-chain weather data, aggregates it using `consensusMedianAggregation`, and evaluates it against a predefined drought threshold. If a drought is detected, it uses the `EVMClient` capability to read active policy IDs and execute the payout transaction on the smart contract.
*   **[cre/workflow.yaml](./cre/workflow.yaml)**
    *   **Description:** The configuration file that defines the local simulation workflow structure. It links the workflow name (`aridguard-local`) to the specific workflow artifacts, including the path to the executable script (`main.ts`), configuration (`config.json`), and required secrets (`secrets.yaml`).
*   **[contracts/contracts/AridGuard.sol](./contracts/contracts/AridGuard.sol)**
    *   **Description:** The primary smart contract. It implements the on-chain settlement layer for the CRE workflow by securely restricting the `executePayout` function with an `onlyCRE` modifier. This ensures that only the authorized Chainlink CRE runtime address can automatically trigger policy payouts based on off-chain deterministic data.
*   **[cre/cre.yaml](./cre/cre.yaml)**
    *   **Description:** The project-level configuration file defining the CRE application's identity (`aridguard-cre`).
*   **[cre/secrets.yaml](./cre/secrets.yaml)**
    *   **Description:** Declares the necessary secret bindings for the CRE workflow, specifically mapping the `CRE_OPENWEATHER_API_KEY` to be securely injected into the runtime environment.

## Setup and Environment Configuration

Follow these step-by-step instructions to configure and run the project locally.

### 1. Smart Contracts Setup (`contracts` folder)

**Installation:**
```bash
cd contracts
npm install
```

**Environment Configuration:**
Copy the `.env.example` file to create a new `.env` file:
```bash
cp .env.example .env
```
*   `PRIVATE_KEY`: Your wallet's private key used to deploy the smart contracts to the network (e.g., Base Sepolia).

**Running / Deployment:**
```bash
npx hardhat compile
# To deploy using Ignition (assuming local or configured testnet)
npx hardhat ignition deploy ignition/modules/AridGuard.js --network base_sepolia
```

### 2. CRE Workflow Setup (`cre` folder)

**Installation:**
```bash
cd cre
npm install
```

**Environment Configuration:**
Copy the `.env.example` file to create a new `.env` file:
```bash
cp .env.example .env
```
*   `CRE_ETH_PRIVATE_KEY`: The private key of the wallet that the CRE EVMClient uses to execute transactions. **This address must be set as the `creAddress` in the deployed AridGuard smart contract.**
*   `CRE_OPENWEATHER_API_KEY`: A valid API key from OpenWeather used by the CRE HTTPClient to fetch rainfall data.

**Running:**
```bash
# Compile and run the workflow simulation locally
npx ts-node main.ts
```

### 3. Frontend Application (`frontend` folder)

**Installation:**
```bash
cd frontend
npm install
```

**Running:**
```bash
npm run dev
```
The frontend will be available at `http://localhost:3000`.

## Project Architecture and Flow

### High-Level Architecture
AridGuard is composed of three interconnected layers:
1.  **User Interface (Frontend):** A Next.js web application utilizing Coinbase OnchainKit for seamless wallet connection and Wagmi/Viem for smart contract interactions.
2.  **On-Chain Settlement (Smart Contracts):** A Solidity smart contract deployed on Base Sepolia that manages insurance policies, secures premium payments, and handles payout execution.
3.  **Off-Chain Compute (Chainlink CRE):** A serverless workflow that bridges real-world weather data to the blockchain, acting as the deterministic trigger for parametric insurance policies.

### Technical Interaction and Data Flow
1.  **Policy Purchase (Frontend -> Smart Contract):** A user (farmer) connects their wallet via the frontend and purchases an insurance policy. The frontend submits a transaction to the `AridGuard.sol` contract's `purchasePolicy` function, passing coordinates and a premium payment. The contract records the policy and holds the premium on-chain.
2.  **Monitoring (CRE Off-Chain):** The Chainlink CRE workflow (`main.ts`) runs on a scheduled cron trigger. Using its `HTTPClient` capability, it securely fetches the latest rainfall data for the covered coordinates from the OpenWeather API.
3.  **Evaluation (CRE Off-Chain):** The workflow aggregates the fetched data (`consensusMedianAggregation`) and checks it against a predefined drought threshold (e.g., `< 10mm` of rainfall).
4.  **Execution (CRE -> Smart Contract):** If the rainfall is below the threshold, the drought condition is met. The CRE workflow uses its `EVMClient` capability to:
    *   Read the contract state (`activePolicyIds`) to find valid policies.
    *   Submit a transaction to the `AridGuard.sol` contract's `executePayout` function.
5.  **Settlement (Smart Contract -> User):** The smart contract verifies that the transaction was sent by the authorized CRE address (`onlyCRE` modifier). It then processes the claim, transferring the payout amount (e.g., 10x the premium) directly to the farmer's wallet.
