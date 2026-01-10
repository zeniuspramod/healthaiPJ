
import { sharedDiagnosticDb } from '@healthai/database'
import crypto from 'crypto'

const INTEGRATION_ID = 'cmk6so09f00lhezratbp4k2u1';
const EXPECTED_ENV_KEY = '12345678901234567890123456789012'; // The one in .env

// Algorithms
const ALGORITHM = "aes-256-gcm"
const IV_LENGTH = 16
const TAG_LENGTH = 16
const KEY_LENGTH = 32

function getKey(secret: string, salt: string): Buffer {
    return crypto.scryptSync(secret, salt, KEY_LENGTH)
}

function decrypt(encryptedData: string, key: Buffer): any {
    try {
        const iv = Buffer.from(encryptedData.slice(0, IV_LENGTH * 2), "hex")
        const tag = Buffer.from(encryptedData.slice(-TAG_LENGTH * 2), "hex")
        const encrypted = encryptedData.slice(IV_LENGTH * 2, -TAG_LENGTH * 2)

        const decipher = crypto.createDecipheriv(ALGORITHM, key, iv)
        decipher.setAuthTag(tag)

        let decrypted = decipher.update(encrypted, "hex", "utf8")
        decrypted += decipher.final("utf8")

        return JSON.parse(decrypted)
    } catch (error) {
        return null; // Failed
    }
}

function encrypt(data: any, key: Buffer): string {
    const iv = crypto.randomBytes(IV_LENGTH)
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv)

    const jsonString = JSON.stringify(data)
    let encrypted = cipher.update(jsonString, "utf8", "hex")
    encrypted += cipher.final("hex")

    const tag = cipher.getAuthTag()
    return iv.toString("hex") + encrypted + tag.toString("hex")
}

async function main() {
    console.log(`Checking Encryption for Integration: ${INTEGRATION_ID}`);

    const integration = await sharedDiagnosticDb.integration.findUnique({
        where: { id: INTEGRATION_ID }
    });

    if (!integration) {
        console.error('Integration not found');
        return;
    }

    const configStr = integration.config as string;

    // 1. Try Fallback Key (Most likely culprit)
    const fallbackKey = getKey("fallback-key-not-secure", "salt");
    let decrypted = decrypt(configStr, fallbackKey);

    if (decrypted) {
        console.log('✅ SUCCESS: Decrypted using Fallback Key!');
        console.log('Use this to re-encrypt with the correct key.');
    } else {
        console.log('❌ Failed to decrypt with Fallback Key.');

        // 2. Try Env Key (Just to check if it's already correct but corrupted?)
        const envKey = getKey(EXPECTED_ENV_KEY, "healthai-integrations");
        decrypted = decrypt(configStr, envKey);

        if (decrypted) {
            console.log('⚠️ WEIRD: Decrypted using Env Key. Why did Server fail?');
        } else {
            console.log('❌ Failed to decrypt with Env Key as well.');
        }
    }

    if (decrypted) {
        console.log('Re-encrypting with Correct Env Key...');
        const correctKey = getKey(EXPECTED_ENV_KEY, "healthai-integrations");
        const newConfig = encrypt(decrypted, correctKey);

        await sharedDiagnosticDb.integration.update({
            where: { id: INTEGRATION_ID },
            data: { config: newConfig }
        });
        console.log('✅ Database Updated with re-encrypted config.');
    } else {
        console.error('⛔ FATAL: Could not decrypt config. The API Key is lost.');
    }
}

main()
    .catch(console.error)
    .finally(async () => {
        await sharedDiagnosticDb.$disconnect();
    });
