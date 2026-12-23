export async function detectDeliveryAddress(): Promise<string> {
  if (!navigator.geolocation) {
    throw new Error('Geolocation is not supported by your browser')
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 60000,
    })
  })

  const { latitude, longitude } = position.coords
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) {
    throw new Error('Could not convert your location into an address')
  }

  const data = await response.json()
  if (data?.display_name) {
    return String(data.display_name)
  }

  return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
}