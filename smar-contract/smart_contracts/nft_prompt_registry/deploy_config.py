"""
Deployment configuration for NFT Prompt Registry smart contract.

This module defines the global state schema and deployment parameters.
"""

# Global State Schema Configuration
# Algorand allows max 64 key-value pairs in global state
# Each key can be up to 64 bytes, each value up to 128 bytes

GLOBAL_STATE_SCHEMA = {
    "num_uints": 1,  # For storing creator address or counter if needed
    "num_byte_slices": 32,  # For storing asset_id -> prompt mappings
}

LOCAL_STATE_SCHEMA = {
    "num_uints": 0,
    "num_byte_slices": 0,
}

# Application configuration
APP_CONFIG = {
    "name": "NFT Prompt Registry",
    "version": "0.1.0",
    "description": "Stores and retrieves AI prompts for NFT asset IDs",
    "global_state_schema": GLOBAL_STATE_SCHEMA,
    "local_state_schema": LOCAL_STATE_SCHEMA,
}


def get_app_spec() -> dict:
    """
    Get the application specification for deployment.

    Returns:
        Dictionary containing app configuration
    """
    return APP_CONFIG


if __name__ == "__main__":
    print("NFT Prompt Registry - Deployment Configuration")
    print("=" * 50)
    print(f"Name: {APP_CONFIG['name']}")
    print(f"Version: {APP_CONFIG['version']}")
    print(f"Description: {APP_CONFIG['description']}")
    print(f"\nGlobal State Schema:")
    print(f"  - Uints: {GLOBAL_STATE_SCHEMA['num_uints']}")
    print(f"  - Byte Slices: {GLOBAL_STATE_SCHEMA['num_byte_slices']}")
    print(f"\nLocal State Schema:")
    print(f"  - Uints: {LOCAL_STATE_SCHEMA['num_uints']}")
    print(f"  - Byte Slices: {LOCAL_STATE_SCHEMA['num_byte_slices']}")
    print(f"\nEstimated Capacity: ~{GLOBAL_STATE_SCHEMA['num_byte_slices']} prompts")
