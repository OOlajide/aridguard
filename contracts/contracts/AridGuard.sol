// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/access/Ownable.sol";

contract AridGuard is Ownable {
    address public creAddress;
    
    struct Policy {
        address farmer;
        int256 lat;
        int256 long;
        uint256 premiumPaid;
        bool isActive;
    }
    
    mapping(bytes32 => Policy) public policies;
    bytes32[] public activePolicyIds;
    
    event PolicyPurchased(bytes32 indexed policyId, address indexed farmer, int256 lat, int256 long, uint256 premium);
    event PayoutExecuted(bytes32 indexed policyId, address indexed farmer, uint256 payoutAmount);
    
    constructor(address _creAddress) Ownable(msg.sender) {
        creAddress = _creAddress;
    }
    
    function setCREAddress(address _creAddress) external onlyOwner {
        creAddress = _creAddress;
    }
    
    modifier onlyCRE() {
        require(msg.sender == creAddress, "Only CRE can execute this");
        _;
    }
    
    function purchasePolicy(int256 lat, int256 long) external payable {
        // Assuming ETH native is used for simplicity, or we can use USDC.
        // For the hackathon, we use native base ETH for simplicity of the contract, pretending it's a USD peg or using OnchainKit for seamless handling.
        require(msg.value > 0, "Premium must be greater than 0");
        
        bytes32 policyId = keccak256(abi.encodePacked(msg.sender, lat, long, block.timestamp));
        
        policies[policyId] = Policy({
            farmer: msg.sender,
            lat: lat,
            long: long,
            premiumPaid: msg.value,
            isActive: true
        });
        
        activePolicyIds.push(policyId);
        
        emit PolicyPurchased(policyId, msg.sender, lat, long, msg.value);
    }
    
    function executePayout(bytes32 policyId) external onlyCRE {
        Policy storage policy = policies[policyId];
        require(policy.isActive, "Policy is not active");
        
        policy.isActive = false; // Prevents double payout
        
        // Payout is 10x the premium
        uint256 payoutAmount = policy.premiumPaid * 10;
        
        require(address(this).balance >= payoutAmount, "Insufficient contract balance");
        
        (bool success, ) = policy.farmer.call{value: payoutAmount}("");
        require(success, "Payout transfer failed");
        
        emit PayoutExecuted(policyId, policy.farmer, payoutAmount);
    }
    
    // To fund the contract for payouts
    receive() external payable {}
}