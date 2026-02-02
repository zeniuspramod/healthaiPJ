import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { getDentalTenantContext } from "../../src/factories/dental-client";
import { managementDb } from "../../src/factories/client-factory";

describe("Phase 10: Future-Proofing Technologies (Blockchain/Web3)", () => {
  let tenantId: string;
  let patientId: string;
  let healthWalletId: string;
  let healthDataNFTId: string;
  let smartContractId: string;

  beforeAll(async () => {
    // Create test tenant in management database
    const timestamp = Date.now();
    const testEmail = `phase10-test-${timestamp}@example.com`;

    const testTenant = await managementDb.tenant.create({
      data: {
        name: "Phase 10 Test Practice",
        type: "dental",
        email: testEmail,
        phone: "+1234567890",
        subdomain: `phase10-test-${timestamp}`,
        deploymentModel: "shared",
        status: "active",
      },
    });
    tenantId = testTenant.id;

    // Create test patient
    const { db } = await getDentalTenantContext(tenantId);
    const patient = await db.patient.create({
      data: {
        tenantId,
        firstName: "Alex",
        lastName: "Thompson",
        dateOfBirth: new Date("1995-09-25"),
        gender: "male",
        phone: "555-0600",
        email: `alex.thompson.${timestamp}@example.com`,
      },
    });
    patientId = patient.id;
  });

  afterAll(async () => {
    // Cleanup dental data
    const { db } = await getDentalTenantContext(tenantId);
    await db.patient.deleteMany({ where: { tenantId } });

    // Cleanup management tenant
    await managementDb.tenant.delete({ where: { id: tenantId } });
  });

  // ============================================
  // PATIENT HEALTH WALLET TESTS
  // ============================================

  describe("Patient Health Wallet (Blockchain)", () => {
    it("should create PatientHealthWallet on Ethereum", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      // Generate unique wallet address using timestamp
      const timestamp = Date.now().toString(16).padStart(40, "0").slice(-40);
      const walletAddress = `0x${timestamp}`;

      const wallet = await db.patientHealthWallet.create({
        data: {
          tenantId,
          patientId,
          walletAddress,
          blockchainNetwork: "ethereum",
          publicKey: "0x04a1b2c3d4e5f6...",
          encryptedPrivateKey: "encrypted_key_data_here",
          patientControlled: true,
          recoveryPhrase: "encrypted_recovery_phrase_here",
          grantedPermissions: [
            {
              grantedTo: "provider-123",
              permission: "read_dental_records",
              grantedDate: new Date(),
              expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
              revoked: false,
            },
          ],
          isActive: true,
          notes: "Patient opted into blockchain-based health records",
        },
      });

      expect(wallet).toBeDefined();
      expect(wallet.walletAddress).toContain("0x");
      expect(wallet.blockchainNetwork).toBe("ethereum");
      expect(wallet.patientControlled).toBe(true);
      healthWalletId = wallet.id;
    });

    it("should create PatientHealthWallet on Polygon", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      // Create another patient
      const timestamp = Date.now();
      const patient2 = await db.patient.create({
        data: {
          tenantId,
          firstName: "Maria",
          lastName: "Garcia",
          dateOfBirth: new Date("1992-04-10"),
          gender: "female",
          phone: "555-0601",
          email: `maria.garcia.${timestamp}@example.com`,
        },
      });

      // Generate unique wallet address using timestamp + offset
      const walletTimestamp = (Date.now() + 1000)
        .toString(16)
        .padStart(40, "0")
        .slice(-40);
      const walletAddress = `0x${walletTimestamp}`;

      const wallet = await db.patientHealthWallet.create({
        data: {
          tenantId,
          patientId: patient2.id,
          walletAddress,
          blockchainNetwork: "polygon",
          publicKey: "0x05b2c3d4e5f6a7...",
          patientControlled: true,
          isActive: true,
        },
      });

      expect(wallet).toBeDefined();
      expect(wallet.blockchainNetwork).toBe("polygon");
    });

    it("should grant and revoke permissions on health wallet", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const updatedWallet = await db.patientHealthWallet.update({
        where: { id: healthWalletId },
        data: {
          grantedPermissions: [
            {
              grantedTo: "provider-123",
              permission: "read_dental_records",
              grantedDate: new Date("2024-01-01"),
              expiryDate: new Date("2025-01-01"),
              revoked: false,
            },
            {
              grantedTo: "specialist-456",
              permission: "read_xrays",
              grantedDate: new Date("2024-03-01"),
              expiryDate: new Date("2024-06-01"),
              revoked: true,
              revokedDate: new Date("2024-04-15"),
              revokedReason: "Treatment completed, access no longer needed",
            },
          ],
        },
      });

      expect(updatedWallet.grantedPermissions).toBeDefined();
    });
  });

  // ============================================
  // HEALTH DATA NFT TESTS
  // ============================================

  describe("Health Data NFTs", () => {
    it("should mint HealthDataNFT for dental record", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      // Generate unique values using timestamp
      const timestamp = Date.now();
      const tokenId = `NFT-DENTAL-${timestamp}`;
      const contractTimestamp = timestamp
        .toString(16)
        .padStart(40, "0")
        .slice(-40);
      const contractAddress = `0x${contractTimestamp}`;

      const nft = await db.healthDataNFT.create({
        data: {
          tenantId,
          patientHealthWalletId: healthWalletId,
          patientId,
          nftType: "dental_record",
          tokenId,
          contractAddress,
          blockchainNetwork: "ethereum",
          metadataUri: "ipfs://QmX1Y2Z3A4B5C6D7E8F9G0H1I2J3K4L5M6N7O8P9Q0R1S",
          metadataHash: "QmX1Y2Z3A4B5C6D7E8F9G0H1I2J3K4L5M6N7O8P9Q0R1S",
          dataType: "comprehensive_dental_record",
          dataId: "record-123",
          dataHash: "sha256:abcdef1234567890...",
          mintedBy: "provider-123",
          transactionHash:
            "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
          transferHistory: [
            {
              from: "0x0000000000000000000000000000000000000000",
              to: "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
              timestamp: new Date(),
              transactionHash:
                "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
              reason: "Initial mint",
            },
          ],
          accessGrants: [
            {
              grantedTo: "provider-123",
              permission: "read",
              grantedDate: new Date(),
              transactionHash: "0x1234567890abcdef...",
            },
          ],
          isActive: true,
        },
      });

      expect(nft).toBeDefined();
      expect(nft.nftType).toBe("dental_record");
      expect(nft.tokenId).toBe(tokenId);
      expect(nft.metadataUri).toContain("ipfs://");
      healthDataNFTId = nft.id;
    });

    it("should mint HealthDataNFT for X-ray image", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      // Generate unique values using timestamp + offset
      const timestamp = Date.now() + 1000;
      const tokenId = `NFT-XRAY-${timestamp}`;
      const contractTimestamp = timestamp
        .toString(16)
        .padStart(40, "0")
        .slice(-40);
      const contractAddress = `0x${contractTimestamp}`;

      const nft = await db.healthDataNFT.create({
        data: {
          tenantId,
          patientHealthWalletId: healthWalletId,
          patientId,
          nftType: "xray_image",
          tokenId,
          contractAddress,
          blockchainNetwork: "ethereum",
          metadataUri: "ipfs://QmA1B2C3D4E5F6G7H8I9J0K1L2M3N4O5P6Q7R8S9T0U1V",
          metadataHash: "QmA1B2C3D4E5F6G7H8I9J0K1L2M3N4O5P6Q7R8S9T0U1V",
          dataType: "periapical_xray",
          dataId: "xray-456",
          dataHash: "sha256:1234567890abcdef...",
          mintedBy: "provider-123",
          transactionHash:
            "0x9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcba",
          isActive: true,
        },
      });

      expect(nft).toBeDefined();
      expect(nft.nftType).toBe("xray_image");
    });

    it("should transfer HealthDataNFT to specialist", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const updatedNFT = await db.healthDataNFT.update({
        where: { id: healthDataNFTId },
        data: {
          transferHistory: [
            {
              from: "0x0000000000000000000000000000000000000000",
              to: "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
              timestamp: new Date("2024-01-01"),
              transactionHash:
                "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
              reason: "Initial mint",
            },
            {
              from: "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
              to: "0x9876543210fedcba9876543210fedcba98765432",
              timestamp: new Date(),
              transactionHash:
                "0x1111222233334444555566667777888899990000aaaabbbbccccddddeeeeffff",
              reason: "Shared with endodontist for consultation",
            },
          ],
        },
      });

      expect(updatedNFT.transferHistory).toHaveLength(2);
    });

    it("should burn HealthDataNFT when no longer needed", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const burnedNFT = await db.healthDataNFT.update({
        where: { id: healthDataNFTId },
        data: {
          isActive: false,
          burnedDate: new Date(),
          burnTransactionHash:
            "0xdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef",
        },
      });

      expect(burnedNFT.isActive).toBe(false);
      expect(burnedNFT.burnedDate).toBeDefined();
    });
  });

  // ============================================
  // SMART INSURANCE CONTRACT TESTS
  // ============================================

  describe("Smart Insurance Contracts", () => {
    it("should deploy SmartInsuranceContract for claim automation", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      // Generate unique contract address using timestamp
      const timestamp = Date.now();
      const contractTimestamp = timestamp
        .toString(16)
        .padStart(40, "0")
        .slice(-40);
      const contractAddress = `0x${contractTimestamp}`;

      const contract = await db.smartInsuranceContract.create({
        data: {
          tenantId,
          patientId,
          contractAddress,
          blockchainNetwork: "ethereum",
          contractType: "claim_automation",
          insuranceProvider: "Delta Dental",
          policyNumber: "DD-987654321",
          coverageAmount: 2000.0,
          deductible: 50.0,
          contractCode: `
            pragma solidity ^0.8.0;
            contract DentalInsuranceClaim {
              function processClaim(uint256 amount, string memory procedureCode) public returns (bool) {
                // Automated claim processing logic
                return true;
              }
            }
          `,
          contractABI: [
            {
              name: "processClaim",
              type: "function",
              inputs: [
                { name: "amount", type: "uint256" },
                { name: "procedureCode", type: "string" },
              ],
              outputs: [{ name: "", type: "bool" }],
            },
          ],
          automationRules: [
            {
              trigger: "claim_submitted",
              condition: "amount <= annual_maximum AND deductible_met",
              action: "auto_approve",
              parameters: {
                maxAmount: 2000.0,
                requiresPreAuth: false,
              },
            },
            {
              trigger: "claim_submitted",
              condition: "amount > 1000",
              action: "request_documentation",
              parameters: {
                requiredDocs: ["xray", "treatment_notes"],
              },
            },
          ],
          deployedBy: "provider-123",
          deploymentTransactionHash:
            "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef",
          status: "active",
          escrowBalance: 0.0,
          currency: "USD",
        },
      });

      expect(contract).toBeDefined();
      expect(contract.contractType).toBe("claim_automation");
      expect(contract.status).toBe("active");
      smartContractId = contract.id;
    });

    it("should execute smart contract for claim processing", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const updatedContract = await db.smartInsuranceContract.update({
        where: { id: smartContractId },
        data: {
          executionHistory: [
            {
              timestamp: new Date(),
              trigger: "claim_submitted",
              action: "auto_approve",
              transactionHash:
                "0xaabbccddeeff00112233445566778899aabbccddeeff00112233445566778899",
              result: {
                approved: true,
                amount: 250.0,
                procedureCode: "D2391",
                processingTime: 2.5,
              },
            },
          ],
        },
      });

      expect(updatedContract.executionHistory).toHaveLength(1);
    });

    it("should deploy SmartInsuranceContract for payment escrow", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      // Generate unique contract address using timestamp + offset
      const timestamp = Date.now() + 2000;
      const contractTimestamp = timestamp
        .toString(16)
        .padStart(40, "0")
        .slice(-40);
      const contractAddress = `0x${contractTimestamp}`;

      const escrowContract = await db.smartInsuranceContract.create({
        data: {
          tenantId,
          patientId,
          contractAddress,
          blockchainNetwork: "polygon",
          contractType: "payment_escrow",
          insuranceProvider: "Cigna Dental",
          policyNumber: "CIG-123456",
          coverageAmount: 1500.0,
          deductible: 100.0,
          automationRules: [
            {
              trigger: "treatment_completed",
              condition: "provider_verified AND patient_confirmed",
              action: "release_payment",
              parameters: {
                releasePercentage: 100,
                holdPeriod: 0,
              },
            },
          ],
          deployedBy: "provider-123",
          deploymentTransactionHash:
            "0x9999888877776666555544443333222211110000aaaabbbbccccddddeeeeffff",
          status: "active",
          escrowBalance: 750.0,
          currency: "USD",
        },
      });

      expect(escrowContract).toBeDefined();
      expect(escrowContract.contractType).toBe("payment_escrow");
      expect(escrowContract.escrowBalance).toBe(750.0);
    });

    it("should pause smart contract", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const pausedContract = await db.smartInsuranceContract.update({
        where: { id: smartContractId },
        data: {
          status: "paused",
        },
      });

      expect(pausedContract.status).toBe("paused");
    });

    it("should terminate smart contract", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const terminatedContract = await db.smartInsuranceContract.update({
        where: { id: smartContractId },
        data: {
          status: "terminated",
          terminatedDate: new Date(),
          terminationReason:
            "Policy expired, patient switched insurance provider",
        },
      });

      expect(terminatedContract.status).toBe("terminated");
      expect(terminatedContract.terminationReason).toBeDefined();
    });
  });

  // ============================================
  // PROPERTY-BASED TESTS
  // ============================================

  describe("Property Tests: Blockchain Infrastructure", () => {
    it("Property: Wallet addresses are valid Ethereum format", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const wallets = await db.patientHealthWallet.findMany({
        where: { tenantId },
      });

      for (const wallet of wallets) {
        // Ethereum addresses start with 0x and are 42 characters long
        expect(wallet.walletAddress).toMatch(/^0x[a-fA-F0-9]{40}$/);
      }
    });

    it("Property: NFT token IDs are unique", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const nfts = await db.healthDataNFT.findMany({
        where: { tenantId },
      });

      const tokenIds = nfts.map((nft) => nft.tokenId);
      const uniqueTokenIds = new Set(tokenIds);

      expect(tokenIds.length).toBe(uniqueTokenIds.size);
    });

    it("Property: Smart contract addresses are valid", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const contracts = await db.smartInsuranceContract.findMany({
        where: { tenantId },
      });

      for (const contract of contracts) {
        expect(contract.contractAddress).toMatch(/^0x[a-fA-F0-9]{40}$/);
      }
    });

    it("Property: NFT metadata URIs use valid protocols", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const nfts = await db.healthDataNFT.findMany({
        where: { tenantId },
      });

      const validProtocols = ["ipfs://", "ar://", "https://"];

      for (const nft of nfts) {
        const hasValidProtocol = validProtocols.some((protocol) =>
          nft.metadataUri.startsWith(protocol),
        );
        expect(hasValidProtocol).toBe(true);
      }
    });

    it("Property: Smart contract escrow balance is non-negative", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const contracts = await db.smartInsuranceContract.findMany({
        where: { tenantId },
      });

      for (const contract of contracts) {
        expect(contract.escrowBalance).toBeGreaterThanOrEqual(0);
      }
    });

    it("Property: Active NFTs have not been burned", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const activeNFTs = await db.healthDataNFT.findMany({
        where: {
          tenantId,
          isActive: true,
        },
      });

      for (const nft of activeNFTs) {
        expect(nft.burnedDate).toBeNull();
        expect(nft.burnTransactionHash).toBeNull();
      }
    });

    it("Property: Burned NFTs have burn transaction hash", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const burnedNFTs = await db.healthDataNFT.findMany({
        where: {
          tenantId,
          isActive: false,
          burnedDate: { not: null },
        },
      });

      for (const nft of burnedNFTs) {
        expect(nft.burnTransactionHash).toBeDefined();
        expect(nft.burnTransactionHash).not.toBeNull();
      }
    });

    it("Property: Patient health wallet is unique per patient", async () => {
      const { db } = await getDentalTenantContext(tenantId);

      const wallets = await db.patientHealthWallet.findMany({
        where: { tenantId },
      });

      const patientIds = wallets.map((w) => w.patientId);
      const uniquePatientIds = new Set(patientIds);

      expect(patientIds.length).toBe(uniquePatientIds.size);
    });
  });
});
