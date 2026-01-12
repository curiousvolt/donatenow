import axios from 'axios';

// Get PayPal API config dynamically (after dotenv is loaded)
function getPayPalConfig() {
    const mode = process.env.PAYPAL_MODE || 'sandbox';
    const baseUrl = mode === 'sandbox'
        ? 'https://api-m.sandbox.paypal.com'
        : 'https://api-m.paypal.com';

    return {
        baseUrl,
        clientId: process.env.PAYPAL_CLIENT_ID || '',
        clientSecret: process.env.PAYPAL_CLIENT_SECRET || ''
    };
}

// Get OAuth 2.0 Access Token
async function getAccessToken(): Promise<string> {
    const config = getPayPalConfig();
    const auth = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64');

    console.log('PayPal Config:', {
        baseUrl: config.baseUrl,
        clientId: config.clientId ? config.clientId.substring(0, 20) + '...' : 'MISSING',
        hasSecret: !!config.clientSecret
    });

    try {
        const response = await axios.post(
            `${config.baseUrl}/v1/oauth2/token`,
            'grant_type=client_credentials',
            {
                headers: {
                    'Authorization': `Basic ${auth}`,
                    'Content-Type': 'application/x-www-form-urlencoded'
                }
            }
        );

        console.log('PayPal Access Token obtained successfully');
        return response.data.access_token;
    } catch (error: any) {
        console.error('PayPal Access Token Error:', error.response?.data || error.message);
        throw new Error('Failed to get PayPal access token: ' + (error.response?.data?.error_description || error.message));
    }
}

// Create PayPal Order
async function createOrder(amountUSD: string, description: string): Promise<string> {
    const config = getPayPalConfig();
    const accessToken = await getAccessToken();

    try {
        const response = await axios.post(
            `${config.baseUrl}/v2/checkout/orders`,
            {
                intent: 'CAPTURE',
                purchase_units: [{
                    amount: {
                        currency_code: 'USD',
                        value: amountUSD
                    },
                    description: description
                }]
            },
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        console.log('PayPal Order Created:', response.data.id);
        return response.data.id; // Order ID
    } catch (error: any) {
        console.error('PayPal Create Order Error:', error.response?.data || error.message);
        throw new Error('Failed to create PayPal order: ' + (error.response?.data?.message || error.message));
    }
}

// Capture Payment
async function capturePayment(orderId: string): Promise<any> {
    const config = getPayPalConfig();
    const accessToken = await getAccessToken();

    try {
        const response = await axios.post(
            `${config.baseUrl}/v2/checkout/orders/${orderId}/capture`,
            {},
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        console.log('PayPal Payment Captured:', response.data);
        return response.data;
    } catch (error: any) {
        console.error('PayPal Capture Payment Error:', error.response?.data || error.message);
        throw new Error('Failed to capture PayPal payment: ' + (error.response?.data?.message || error.message));
    }
}

export { createOrder, capturePayment };
