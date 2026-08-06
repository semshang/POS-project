const axios = require('axios');
const createHttpError = require('http-errors');
const config = require('../config/config');

exports.processBulkSync = async (req, res, next) => {
    try {
        const { actions } = req.body;
        if (!actions || !Array.isArray(actions)) {
            return next(createHttpError(400, "Invalid sync payload"));
        }

        const results = [];
        const token = req.headers.authorization; // Pass the token along

        // Process sequentially to avoid race conditions (e.g. creating a table, then updating it)
        for (const action of actions) {
            const { id, url, method, data } = action;
            try {
                // Determine absolute URL for loopback
                // Assuming url is a relative path like '/table' or absolute like 'http://...'
                let targetUrl = url;
                if (!targetUrl.startsWith('http')) {
                    // Extract path if it contains /api
                    const path = targetUrl.includes('/api') ? targetUrl : `/api${targetUrl.startsWith('/') ? '' : '/'}${targetUrl}`;
                    targetUrl = `http://127.0.0.1:${config.port}${path}`;
                }

                const response = await axios({
                    method: method,
                    url: targetUrl,
                    data: data,
                    headers: {
                        Authorization: token
                    }
                });
                
                results.push({ id, status: 'success', data: response.data });
            } catch (err) {
                console.error(`Sync error for action ${id} (${method} ${url}):`, err.message);
                results.push({ 
                    id, 
                    status: 'failed', 
                    error: err.response ? err.response.data : err.message,
                    statusCode: err.response ? err.response.status : 500
                });
            }
        }

        res.json({
            success: true,
            message: "Sync processed",
            results
        });

    } catch (error) {
        next(createHttpError(500, "Bulk sync processing failed"));
    }
};
