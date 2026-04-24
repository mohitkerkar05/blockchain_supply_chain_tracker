import Web3 from "web3";

let web3;

const loadWeb3 = async () => {
  if (window.ethereum) {
    web3 = new Web3(window.ethereum);

    try {
      await window.ethereum.request({ method: "eth_requestAccounts" });
      console.log("Metamask connected");
    } catch (error) {
      console.error("User denied access");
    }
  } else {
    alert("Please install MetaMask!");
  }

  return web3;
};

export default loadWeb3;