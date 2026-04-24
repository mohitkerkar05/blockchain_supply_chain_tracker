// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract SupplyChain {

    enum Role { None, Manufacturer, Distributor, Retailer }

    struct Product {
        uint id;
        string name;
        address owner;
        string status;
    }

    struct Approval {
        uint approvalCount;
        mapping(address => bool) voted;
    }

    uint public productCount = 0;

    mapping(uint => Product) public products;
    mapping(uint => string[]) public productHistory;
    mapping(address => Role) public roles;
    mapping(uint => Approval) public approvals;

    event ProductCreated(uint id, string name, address owner);
    event ProductTransferred(uint id, address from, address to);
    event StatusUpdated(uint id, string status);
    event TransferApproved(uint id, address approver, uint totalApprovals);

    function assignRole(address _user, Role _role) public {
        roles[_user] = _role;
    }

    function createProduct(string memory _name) public {
        require(roles[msg.sender] == Role.Manufacturer, "Not manufacturer");

        productCount++;

        products[productCount] = Product(
            productCount,
            _name,
            msg.sender,
            "Created"
        );

        productHistory[productCount].push("Created");

        emit ProductCreated(productCount, _name, msg.sender);
    }

    function approveTransfer(uint _id) public {
        require(roles[msg.sender] != Role.None, "Not authorized");
        require(!approvals[_id].voted[msg.sender], "Already voted");

        approvals[_id].voted[msg.sender] = true;
        approvals[_id].approvalCount++;

        emit TransferApproved(_id, msg.sender, approvals[_id].approvalCount);
    }

    function transferProduct(uint _id, address _to) public {
        require(products[_id].owner == msg.sender, "Not owner");
        require(approvals[_id].approvalCount >= 2, "Not enough approvals");

        products[_id].owner = _to;

        productHistory[_id].push("Transferred");

        emit ProductTransferred(_id, msg.sender, _to);
    }

    function updateStatus(uint _id, string memory _status) public {
        require(products[_id].owner == msg.sender, "Not owner");

        products[_id].status = _status;
        productHistory[_id].push(_status);

        emit StatusUpdated(_id, _status);
    }

    function getHistory(uint _id) public view returns (string[] memory) {
        return productHistory[_id];
    }

    function getApprovalCount(uint _id) public view returns (uint) {
        return approvals[_id].approvalCount;
    }
}