const BASE_URL = 'http://localhost:3004';

const pages = [
    '/login',
    '/forgot-password',
    '/reset-password', // might need token, but should at least return 200 (or render error UI)
    '/activate'
];

async function checkPages() {
    console.log(`Checking pages on ${BASE_URL}...`);
    let hasError = false;

    for (const page of pages) {
        try {
            const res = await fetch(`${BASE_URL}${page}`);
            if (res.status === 200) {
                console.log(`✅ ${page} - OK`);

                // Check headers for /login
                if (page === '/login') {
                    const securityHeaders = [
                        'x-frame-options',
                        'x-content-type-options',
                        'strict-transport-security',
                        'referrer-policy'
                    ];
                    console.log('   Security Headers:');
                    securityHeaders.forEach(h => {
                        console.log(`   - ${h}: ${res.headers.get(h) || 'MISSING'}`);
                    });
                }
            } else {
                console.error(`❌ ${page} - Status ${res.status}`);
                hasError = true;
            }
        } catch (e) {
            console.error(`❌ ${page} - Connection Failed: ${e.message}`);
            hasError = true;
        }
    }

    if (hasError) {
        console.error('Smoke tests failed!');
        process.exit(1);
    } else {
        console.log('All pages accessible.');
    }
}

checkPages();
