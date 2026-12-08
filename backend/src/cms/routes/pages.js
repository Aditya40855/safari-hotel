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

    db.query(sql,
        [title, slug, page_type, seo_title, seo_description],
        (err, result) => {

            if (err) {
                return res.status(500).json(err);
            }

            res.json({
                success: true,
                page_id: result.insertId
            });

        });

});

module.exports = router;