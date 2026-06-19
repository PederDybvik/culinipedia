export default function ApiDocsPage() {
    return (
        <main className="api-docs-shell">
            <div id="swagger-ui" />
            <link
                href="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui.css"
                rel="stylesheet"
            />
            <script src="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui-bundle.js" />
            <script
                dangerouslySetInnerHTML={{
                    __html: `
                        window.addEventListener("load", function () {
                            window.ui = SwaggerUIBundle({
                                url: "/api/openapi",
                                dom_id: "#swagger-ui",
                                deepLinking: true,
                                presets: [SwaggerUIBundle.presets.apis],
                                layout: "BaseLayout"
                            });
                        });
                    `,
                }}
            />
        </main>
    );
}
