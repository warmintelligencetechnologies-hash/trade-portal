//+------------------------------------------------------------------+
//| TradePortal.mq5                                                  |
//| Polls the Trade Portal API and places limit orders.              |
//| One trade per pair per 20 minutes.                               |
//+------------------------------------------------------------------+
#property copyright "Trade Portal"
#property version   "1.00"
#property strict

#include <Trade\Trade.mqh>

input string InpApiUrl    = "https://your-app.vercel.app"; // API Base URL (no trailing slash)
input string InpApiKey    = "your-ea-api-key";             // EA API Key
input int    InpPollSecs  = 5;                             // Poll interval in seconds
input int    InpMagic     = 20240001;                      // Magic number for orders

#define COOLDOWN_MINUTES 20
#define MAX_SYMBOLS      100

CTrade g_trade;

string   g_cooldownSymbols[MAX_SYMBOLS];
datetime g_cooldownUntil[MAX_SYMBOLS];
int      g_cooldownCount = 0;

//+------------------------------------------------------------------+
int OnInit()
{
   g_trade.SetExpertMagicNumber(InpMagic);
   g_trade.SetDeviationInPoints(10);
   g_trade.SetTypeFilling(ORDER_FILLING_RETURN);

   if (!EventSetTimer(InpPollSecs))
   {
      Print("Failed to set timer.");
      return INIT_FAILED;
   }

   // Validate URL is configured
   if (StringFind(InpApiUrl, "your-app") >= 0)
   {
      Print("WARNING: API URL is not configured. Update InpApiUrl in EA inputs.");
   }

   Print("TradePortal EA started. Polling every ", InpPollSecs, "s → ", InpApiUrl);
   return INIT_SUCCEEDED;
}

//+------------------------------------------------------------------+
void OnDeinit(const int reason)
{
   EventKillTimer();
}

//+------------------------------------------------------------------+
void OnTick() {}

//+------------------------------------------------------------------+
void OnTimer()
{
   string json = FetchPendingTrade();
   if (json == "" || StringFind(json, "\"id\"") < 0) return;

   string id        = JsonExtractString(json, "id");
   string symbol    = JsonExtractString(json, "symbol");
   string direction = JsonExtractString(json, "direction");
   double entry     = StringToDouble(JsonExtractString(json, "entry_price"));
   double sl        = StringToDouble(JsonExtractString(json, "sl"));
   double tp        = StringToDouble(JsonExtractString(json, "tp"));
   double lots      = StringToDouble(JsonExtractString(json, "lot_size"));

   if (id == "" || symbol == "" || direction == "" || entry == 0 || lots == 0)
   {
      Print("Received malformed trade payload, skipping. JSON: ", json);
      return;
   }

   if (IsOnCooldown(symbol))
   {
      int remaining = (int)((CooldownUntil(symbol) - TimeCurrent()) / 60);
      Print("Cooldown active for ", symbol, ". ~", remaining, " min remaining. Trade ID ", id, " ignored.");
      return;
   }

   bool success = PlaceLimitOrder(symbol, direction, entry, sl, tp, lots);
   MarkTradeExecuted(id, success ? "executed" : "failed");

   if (success)
   {
      SetCooldown(symbol);
      Print("Order placed and cooldown set for ", symbol, " (", COOLDOWN_MINUTES, " min).");
   }
}

//+------------------------------------------------------------------+
string FetchPendingTrade()
{
   string url     = InpApiUrl + "/api/pending-trade";
   string headers = "X-API-Key: " + InpApiKey + "\r\n";
   char   postData[];
   char   response[];
   string responseHeaders;

   ResetLastError();
   int httpCode = WebRequest("GET", url, headers, 5000, postData, response, responseHeaders);

   if (httpCode == -1)
   {
      int err = GetLastError();
      if (err == 4014)
         Print("WebRequest blocked. Add '", InpApiUrl, "' to Tools → Options → Expert Advisors → Allowed URLs.");
      else
         Print("WebRequest error: ", err);
      return "";
   }

   if (httpCode != 200)
   {
      Print("API returned HTTP ", httpCode);
      return "";
   }

   return CharArrayToString(response, 0, WHOLE_ARRAY, CP_UTF8);
}

//+------------------------------------------------------------------+
bool PlaceLimitOrder(string symbol, string direction, double entry,
                     double sl, double tp, double lots)
{
   if (!SymbolSelect(symbol, true))
   {
      Print("Symbol not found in Market Watch: ", symbol);
      return false;
   }

   int digits = (int)SymbolInfoInteger(symbol, SYMBOL_DIGITS);
   entry = NormalizeDouble(entry, digits);
   sl    = NormalizeDouble(sl,    digits);
   tp    = NormalizeDouble(tp,    digits);

   ENUM_ORDER_TYPE orderType = (direction == "BUY") ? ORDER_TYPE_BUY_LIMIT : ORDER_TYPE_SELL_LIMIT;

   bool result = g_trade.OrderOpen(
      symbol,
      orderType,
      lots,
      0,         // stoplimit price (unused for limit orders)
      entry,
      sl,
      tp,
      ORDER_TIME_GTC,
      0,
      "TradePortal"
   );

   if (result)
   {
      Print("PLACED: ", direction, " LIMIT ", lots, " ", symbol,
            " @ ", entry, "  SL:", sl, "  TP:", tp);
   }
   else
   {
      Print("FAILED: ", direction, " LIMIT ", symbol,
            " — ", g_trade.ResultRetcodeDescription(),
            " (", g_trade.ResultRetcode(), ")");
   }

   return result;
}

//+------------------------------------------------------------------+
void MarkTradeExecuted(string id, string status)
{
   string url     = InpApiUrl + "/api/execute-trade";
   string headers = "Content-Type: application/json\r\nX-API-Key: " + InpApiKey + "\r\n";
   string bodyStr = "{\"id\":\"" + id + "\",\"status\":\"" + status + "\"}";

   char post[];
   char response[];
   string responseHeaders;

   StringToCharArray(bodyStr, post, 0, StringLen(bodyStr));
   ArrayResize(post, StringLen(bodyStr)); // trim null terminator

   int httpCode = WebRequest("POST", url, headers, 5000, post, response, responseHeaders);

   if (httpCode != 200)
      Print("MarkTradeExecuted failed for ID ", id, " — HTTP ", httpCode);
}

//+------------------------------------------------------------------+
// Cooldown helpers
//+------------------------------------------------------------------+
bool IsOnCooldown(string symbol)
{
   for (int i = 0; i < g_cooldownCount; i++)
   {
      if (g_cooldownSymbols[i] == symbol)
         return (TimeCurrent() < g_cooldownUntil[i]);
   }
   return false;
}

datetime CooldownUntil(string symbol)
{
   for (int i = 0; i < g_cooldownCount; i++)
   {
      if (g_cooldownSymbols[i] == symbol)
         return g_cooldownUntil[i];
   }
   return 0;
}

void SetCooldown(string symbol)
{
   datetime until = TimeCurrent() + COOLDOWN_MINUTES * 60;
   for (int i = 0; i < g_cooldownCount; i++)
   {
      if (g_cooldownSymbols[i] == symbol)
      {
         g_cooldownUntil[i] = until;
         return;
      }
   }
   if (g_cooldownCount < MAX_SYMBOLS)
   {
      g_cooldownSymbols[g_cooldownCount] = symbol;
      g_cooldownUntil[g_cooldownCount]   = until;
      g_cooldownCount++;
   }
}

//+------------------------------------------------------------------+
// Minimal JSON string extractor — handles string and number values.
// Finds the first occurrence of "key" and returns its value.
//+------------------------------------------------------------------+
string JsonExtractString(string json, string key)
{
   string search = "\"" + key + "\"";
   int pos = StringFind(json, search);
   if (pos < 0) return "";

   pos += StringLen(search);

   // Skip whitespace and colon
   int len = StringLen(json);
   while (pos < len)
   {
      ushort c = StringGetCharacter(json, pos);
      if (c != ' ' && c != ':' && c != '\t') break;
      pos++;
   }

   if (pos >= len) return "";

   ushort first = StringGetCharacter(json, pos);

   if (first == '"')
   {
      // String value
      pos++;
      string result = "";
      while (pos < len)
      {
         ushort c = StringGetCharacter(json, pos);
         if (c == '"') break;
         // Handle basic escape sequences
         if (c == '\\' && pos + 1 < len)
         {
            pos++;
            c = StringGetCharacter(json, pos);
         }
         result += ShortToString(c);
         pos++;
      }
      return result;
   }
   else
   {
      // Number / boolean / null — read until delimiter
      int start = pos;
      while (pos < len)
      {
         ushort c = StringGetCharacter(json, pos);
         if (c == ',' || c == '}' || c == ']' || c == ' ' || c == '\n' || c == '\r') break;
         pos++;
      }
      return StringSubstr(json, start, pos - start);
   }
}
