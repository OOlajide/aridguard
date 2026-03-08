import { cre, consensusMedianAggregation, type HTTPSendRequester, type Runtime, ok, json, Runner, encodeCallMsg, prepareReportRequest, LAST_FINALIZED_BLOCK_NUMBER, getNetwork, bytesToHex } from "@chainlink/cre-sdk";
import { z } from "zod";
import { encodeFunctionData, decodeFunctionResult, zeroAddress, type Address } from "viem";

const configSchema = z.object({
  schedule: z.string(),
  weatherApiUrl: z.string(),
  thresholdRainfall: z.number(),
  evm: z.object({
    chainSelectorName: z.string(),
    contractAddress: z.string()
  }).optional()
});

type Config = z.infer<typeof configSchema>;

const fetchAndParse = (sendRequester: HTTPSendRequester, config: Config, apiKey: string) => {
  const url = config.weatherApiUrl.includes("?") 
    ? `${config.weatherApiUrl}&appid=${apiKey}` 
    : `${config.weatherApiUrl}?appid=${apiKey}`;

  const response = sendRequester
    .sendRequest({ url: url, method: "GET" })
    .result();

  if (!ok(response)) {
    throw new Error(`HTTP request failed with status: ${response.statusCode}`);
  }

  const externalResp = json(response) as any;
  const rainfall = externalResp.rain ? externalResp.rain["1h"] || 0 : 0;
  return rainfall;
};

const onCronTrigger = (runtime: Runtime<Config>) => {
  const secretResponse = runtime.getSecret({ id: "OPENWEATHER_API_KEY" }).result();
  const apiKey = secretResponse.value;

  const httpCapability = new cre.capabilities.HTTPClient();
  const medianRainfall = httpCapability
    .sendRequest(runtime, fetchAndParse, consensusMedianAggregation())(runtime.config, apiKey)
    .result();

  runtime.log(`Aggregated median rainfall: ${medianRainfall} mm`);

  if (medianRainfall < runtime.config.thresholdRainfall) {
     runtime.log(`ALERT: Drought condition detected! Rainfall ${medianRainfall} is below threshold ${runtime.config.thresholdRainfall}.`);
     
     const chainName = runtime.config.evm?.chainSelectorName || "base-sepolia";
     const contractAddress = (runtime.config.evm?.contractAddress || "0x23d747751abF06b68539f0684abe21E2A76901fc") as Address;
     
     const network = getNetwork({
       chainFamily: "evm",
       chainSelectorName: chainName,
       isTestnet: true,
     });
     
     if (!network) throw new Error(`Network ${chainName} not found`);

     const evmClient = new cre.capabilities.EVMClient(network.chainSelector.selector);

     // 1. Read first active policy ID
     const readAbi = [{ type: "function", name: "activePolicyIds", inputs: [{ type: "uint256", name: "" }], outputs: [{ type: "bytes32", name: "" }], stateMutability: "view" }] as const;
     const readData = encodeFunctionData({
       abi: readAbi,
       functionName: "activePolicyIds",
       args: [0n]
     });

     runtime.log(`Reading active policies from contract at ${contractAddress}...`);
     const contractCall = evmClient.callContract(runtime, {
       call: encodeCallMsg({
         from: zeroAddress,
         to: contractAddress,
         data: readData,
       }),
       blockNumber: LAST_FINALIZED_BLOCK_NUMBER,
     }).result();

     const policyId = decodeFunctionResult({
       abi: readAbi,
       functionName: "activePolicyIds",
       data: bytesToHex(contractCall.data),
     });

     runtime.log(`Found active policy ID: ${policyId}. Executing payout transaction on Base...`);
     
     // 2. Write (Execute Payout)
     const writeAbi = [{ type: "function", name: "executePayout", inputs: [{ type: "bytes32", name: "policyId" }], outputs: [], stateMutability: "nonpayable" }] as const;
     const writeData = encodeFunctionData({
       abi: writeAbi,
       functionName: "executePayout",
       args: [policyId as `0x${string}`],
     });
     
     runtime.report(prepareReportRequest(writeData)).result();
     
     return `Payout Executed for rainfall: ${medianRainfall}. Policy ID: ${policyId}`;
  }

  return `Rainfall normal: ${medianRainfall}`;
};

const initWorkflow = (config: Config) => {
  const cron = new cre.capabilities.CronCapability();
  return [cre.handler(cron.trigger({ schedule: config.schedule }), onCronTrigger)];
};

export async function main() {
  const runner = await Runner.newRunner<Config>({ configSchema });
  await runner.run(initWorkflow);
}