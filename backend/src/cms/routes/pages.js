const express = require("express");
const router = express.Router();
const db = require('../../db');

router.get("/", (req, res) => {
    res.json({
        status: "CMS API working",
        message: "CMS router connected successfully"
    });
});

router.post("/create", async (req, res) => {

    const {
        title,
        slug,
        page_type,
        seo_title,
        seo_description
    } = req.body;

    const sql = `
    INSERT INTO cms_pages
    (title, slug, page_type, seo_title, seo_description)
    VALUES (?, ?, ?, ?, ?)
    `;

    try {
        const { rows } = await db.query(sql, [title, slug, page_type, seo_title, seo_description]);
        res.json({ success: true, page_id: rows.insertId });
    } catch (err) {
        res.status(500).json({ error: "Failed to create page" });
    }

});

module.exports = router;