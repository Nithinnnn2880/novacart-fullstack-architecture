const WAF_RULES = [
  {
    id: "WAF-SQLI-01",
    category: "SQL Injection",
    pattern:
      /(\bunion\b\s+\bselect\b|\bor\b\s+1\s*=\s*1\b|;\s*drop\s+table\b|\bsleep\s*\(\s*\d+\s*\)|'\s*or\s*'1'\s*=\s*'1)/i,
  },
  {
    id: "WAF-XSS-01",
    category: "Cross-Site Scripting (XSS)",
    pattern:
      /(<\s*script\b|javascript\s*:|\bon(?:error|load|click|mouseover)\s*=|<\s*iframe\b)/i,
  },
  {
    id: "WAF-LFI-01",
    category: "Path Traversal",
    pattern: /(\.\.[/\\]|%2e%2e%2f|%2e%2e%5c|\/etc\/passwd)/i,
  },
];

const BLOCKED_BOT_PATTERN =
  /(sqlmap|nikto|nessus|masscan|acunetix|nmap|dirbuster|gobuster)/i;

export class WafMonitor {
  constructor() {
    this.blockedCount = 0;
    this.recentBlocks = [];
  }

  inspect({ url, headers, bodyText = "" }) {
    const userAgent = String(headers["user-agent"] || "");
    if (BLOCKED_BOT_PATTERN.test(userAgent)) {
      return this.#recordBlock("WAF-BOT-01", "Malicious Bot / Scanner", url, userAgent);
    }

    let decodedUrl = url;
    try {
      decodedUrl = decodeURIComponent(url);
    } catch {
      decodedUrl = url;
    }

    const targets = [url, decodedUrl, bodyText];
    for (const rule of WAF_RULES) {
      if (targets.some((value) => value && rule.pattern.test(value))) {
        return this.#recordBlock(rule.id, rule.category, url, userAgent);
      }
    }

    return { allowed: true };
  }

  #recordBlock(ruleId, category, url, userAgent) {
    this.blockedCount += 1;
    const entry = {
      ruleId,
      category,
      url,
      userAgent: userAgent.slice(0, 80) || "(none)",
      timestamp: new Date().toISOString(),
    };
    this.recentBlocks = [entry, ...this.recentBlocks].slice(0, 20);
    return { allowed: false, ...entry };
  }

  stats() {
    return {
      blockedCount: this.blockedCount,
      recentBlocks: this.recentBlocks,
    };
  }
}
