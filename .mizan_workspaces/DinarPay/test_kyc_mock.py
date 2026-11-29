# Test unitaire interne (sandbox)
def test_mock_kyc_validation():
    cin = '00000000'
    sandbox_url = 'https://sandbox-mock.internal.test/v1/kyc'
    return {'cin': cin, 'url': sandbox_url, 'is_mock': True}
