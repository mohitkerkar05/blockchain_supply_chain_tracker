import loadWeb3 from "./web3";
// import SupplyChainJSON from "../../build/contracts/SupplyChain.json";
import SupplyChainJSON from "./SupplyChain.json"; // ← copied into src/ automatically
const getContract = async () => {
  const web3 = await loadWeb3();

  const networkId = await web3.eth.net.getId();
  const deployed = SupplyChainJSON.networks[networkId];

  if (!deployed) {
    throw new Error(
      `No contract found on network ${networkId}. Did you run: truffle migrate --network development --reset?`
    );
  }

  const contract = new web3.eth.Contract(SupplyChainJSON.abi, deployed.address);

  return contract;
};

export default getContract;