function loadAverageRating(ProductId) {
    $.ajax({
        url: base_url + "product/review/average-rating/" + ProductId,
        method: "GET",
        dataType: "json",
        success: function (response) {
            if (response.status === 'success') {
                $('.review-stars-' + ProductId).html(response.review);
            }
        },
        error: function () {
            console.error("Failed to load rating.");
        }
    });
}
