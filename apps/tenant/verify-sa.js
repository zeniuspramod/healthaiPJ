/* eslint-disable no-restricted-syntax -- Test/utility script with hardcoded URLs for development */

async function checkSuperAdmin() {
    try {
        const url = 'http://localhost:3000/api/tenants';
        const key = 'development-super-admin-key';

        console.log(`Checking GET ${url} ...`);

        const res = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'x-super-admin-key': key
            }
        });

        console.log(`Response: ${res.status} ${res.statusText}`);
        const text = await res.text();

        try {
            const json = JSON.parse(text);
            console.log('SUCCESS: API returned JSON');
            console.log('Sample:', JSON.stringify(json).substring(0, 100));
        } catch (e) {
            console.log('FAILURE: API returned HTML/Non-JSON');
            console.log('Body Preview:', text.substring(0, 500));
        }

    } catch (e) {
        console.error('Connection Error:', e.message);
    }
}

checkSuperAdmin();
