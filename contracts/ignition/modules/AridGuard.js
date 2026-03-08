import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("AridGuardModule", (m) => {
  // For this hackathon demo, we will set the deployer's wallet address as the initial "CRE Address"
  // This allows you to easily simulate the payout transaction from a script later.
  const deployer = m.getAccount(0);

  const aridGuard = m.contract("AridGuard", [deployer]);

  return { aridGuard };
});
