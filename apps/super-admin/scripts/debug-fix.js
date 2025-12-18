
// Using built-in fetch (Node 18+)

async function main() {
    try {
        const res = await fetch('http://localhost:3000/api/fix-tenant', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-super-admin-key': 'development-super-admin-key'
            },
            body: JSON.stringify({})
        });

        console.log('Status:', res.status);
        const text = await res.text();
        console.log('Body:', text);
    } catch (e) {
        console.error('Fetch error:', e);
    }
}

main();
