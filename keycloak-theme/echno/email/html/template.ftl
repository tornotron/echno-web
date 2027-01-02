<#--
  The frame around every email. Each email's own template is Keycloak's.
  Mail apps ignore most stylesheets, so the styles are written inline, in
  Blueprint's light colours. The link in the message becomes the button. Every
  email also has a plain text form with the address written out.
-->
<#macro emailLayout>
<#local content><#nested></#local>
<#local html = content?markup_string>
<#local html = html
  ?replace("<a ", "<a class=\"button\" style=\"display:inline-block;padding:11px 20px;border-radius:11px;background-color:#1263a6;color:#fafcfe;font-weight:500;text-decoration:none\" ")
  ?replace("<p>", "<p style=\"margin:0 0 16px\">")>
<!DOCTYPE html>
<html<#if (locale.language)?has_content> lang="${locale.language}"</#if>>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <style>
    @media (prefers-color-scheme: dark) {
      .page { background-color: #14202d !important; }
      .card { background-color: #1e2b38 !important; border-color: #354251 !important; color: #dbe2e9 !important; }
      .brand { color: #dbe2e9 !important; }
      .button { background-color: #87b2df !important; color: #0b1723 !important; }
    }
  </style>
</head>
<body class="page" style="margin:0;padding:0;background-color:#e8f0f8">
<table role="presentation" class="page" width="100%" cellpadding="0" cellspacing="0" style="background-color:#e8f0f8">
  <tr>
    <td align="center" style="padding:32px 16px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;text-align:left">
        <tr>
          <td class="brand" style="padding:0 4px 16px;color:#15335f;font-size:22px;font-weight:700;letter-spacing:-0.02em">Echno</td>
        </tr>
        <tr>
          <td class="card" style="padding:28px 28px 12px;border:1px solid #d3dce5;border-radius:15px;background-color:#fdfeff;color:#131f2c;font-size:15px;line-height:1.55">
            ${html?no_esc}
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>
</#macro>
