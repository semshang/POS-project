const fs = require('fs');

const magicByteValidator = async (req, res, next) => {
    if (!req.file) return next();
    
    try {
        const { fileTypeFromFile } = await import('file-type');
        const type = await fileTypeFromFile(req.file.path);
        
        if (!type || !['image/jpeg', 'image/png', 'image/webp'].includes(type.mime)) {
            if (fs.existsSync(req.file.path)) {
                fs.unlinkSync(req.file.path);
            }
            return res.status(400).json({ 
                success: false, 
                message: "Invalid file content \u2014 file does not match an allowed image type." 
            });
        }
        
        next();
    } catch (e) {
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        next(e);
    }
};

module.exports = { magicByteValidator };
